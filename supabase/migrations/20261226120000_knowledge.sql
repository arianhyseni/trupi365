-- Knowledge from the trainer: what they add in the admin panel, and what Claude proposes after reading it.
-- Nothing changes a program until the super admin approves it.

create table public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('file', 'link', 'note')),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  -- Only one of these is filled in, the one that belongs to the kind.
  file_path text,
  url text check (url ~ '^https?://' and char_length(url) <= 2000),
  body text check (char_length(btrim(body)) between 1 and 20000),
  created_at timestamptz not null default now(),
  -- Set by hand after reading.
  read_at timestamptz,
  check ((kind = 'file') = (file_path is not null) and (kind = 'link') = (url is not null) and (kind = 'note') = (body is not null))
);

create table public.proposals (
  id bigint generated always as identity primary key,
  -- rule: a number of the programs. exercise: one more exercise for the programs. option: something new that has to be built.
  kind text not null check (kind in ('rule', 'exercise', 'option')),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  reason text not null check (char_length(btrim(reason)) between 1 and 1000),
  -- Who it is for, and where it comes from, with the page.
  audience text not null check (char_length(btrim(audience)) between 1 and 300),
  origin text not null check (char_length(btrim(origin)) between 1 and 300),
  source_id uuid references public.knowledge_sources (id) on delete set null,
  -- What src/lib/programChanges.ts reads: {"rule", "value"} or {"exercise", "beside", ...}. Empty for options.
  change jsonb check (jsonb_typeof(change) = 'object'),
  status text not null default 'open' check (status in ('open', 'commented', 'approved', 'declined')),
  -- What the trainer wants different.
  comment text check (char_length(btrim(comment)) between 1 and 1000),
  created_at timestamptz not null default now(),
  -- The last yes. It stays after an undo, because members may have results with that exercise.
  approved_at timestamptz,
  decided_at timestamptz,
  check ((kind = 'option') = (change is null))
);

alter table public.knowledge_sources enable row level security;
alter table public.proposals enable row level security;
revoke all on public.knowledge_sources, public.proposals from anon, authenticated;

alter table public.admin_log
  drop constraint admin_log_action_check,
  add constraint admin_log_action_check
    check (action in ('block', 'unblock', 'delete', 'make_admin', 'remove_admin', 'exercise', 'announcement', 'approve', 'unapprove',
      'add_source', 'delete_source', 'approve_proposal', 'decline_proposal', 'comment_proposal', 'reopen_proposal'));

-- The files are private: only admins can add, open and delete them.
insert into storage.buckets (id, name, public, file_size_limit) values ('knowledge', 'knowledge', false, 52428800);
create policy "Admins add knowledge files" on storage.objects
  for insert to authenticated with check (bucket_id = 'knowledge' and (select public.my_admin_role()) is not null);
create policy "Admins open knowledge files" on storage.objects
  for select to authenticated using (bucket_id = 'knowledge' and (select public.my_admin_role()) is not null);
create policy "Admins delete knowledge files" on storage.objects
  for delete to authenticated using (bucket_id = 'knowledge' and (select public.my_admin_role()) is not null);

create function public.admin_knowledge()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return jsonb_build_object(
    'sources', (
      select coalesce(jsonb_agg(to_jsonb(s) || jsonb_build_object('proposals', (select count(*) from public.proposals p where p.source_id = s.id)) order by s.created_at desc, s.id), '[]')
      from public.knowledge_sources s
    ),
    'proposals', (select coalesce(jsonb_agg(to_jsonb(p) order by p.id desc), '[]') from public.proposals p)
  );
end;
$$;

create function public.admin_add_source(kind text, title text, file_path text default null, url text default null, body text default null)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  insert into public.knowledge_sources (kind, title, file_path, url, body)
    values (admin_add_source.kind, btrim(admin_add_source.title), admin_add_source.file_path, btrim(admin_add_source.url), btrim(admin_add_source.body));
  insert into public.admin_log (admin_id, action) values (auth.uid(), 'add_source');
end;
$$;

/* The page deletes the file itself first. Proposals from the source stay. */
create function public.admin_delete_source(source uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  delete from public.knowledge_sources where id = source;
  if not found then return; end if;
  insert into public.admin_log (admin_id, action) values (auth.uid(), 'delete_source');
end;
$$;

/* Only the super admin decides. new_value replaces the number of a rule. new_comment goes with 'commented'. */
create function public.admin_decide_proposal(proposal bigint, decision text, new_value jsonb default null, new_comment text default null)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin(super_only => true);
  update public.proposals p set
    status = decision,
    change = case when p.kind = 'rule' and new_value is not null then jsonb_set(p.change, '{value}', new_value) else p.change end,
    comment = case when decision = 'commented' then nullif(btrim(new_comment), '') else p.comment end,
    approved_at = case when decision = 'approved' then now() else p.approved_at end,
    decided_at = case when decision = 'open' then null else now() end
    where p.id = proposal and p.status <> decision;
  if not found then return; end if;
  insert into public.admin_log (admin_id, action) values (auth.uid(),
    case decision when 'approved' then 'approve_proposal' when 'declined' then 'decline_proposal' when 'commented' then 'comment_proposal' else 'reopen_proposal' end);
end;
$$;

/* What the programs of members use, the oldest yes first. An exercise that was taken back is still described, but not active. */
create function public.program_changes()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('change', change, 'active', status = 'approved') order by approved_at, id), '[]')
  from public.proposals
  where approved_at is not null and (kind = 'exercise' or (kind = 'rule' and status = 'approved'))
$$;

revoke execute on function
  public.admin_knowledge(), public.admin_add_source(text, text, text, text, text), public.admin_delete_source(uuid),
  public.admin_decide_proposal(bigint, text, jsonb, text), public.program_changes()
  from public, anon, authenticated;
grant execute on function
  public.admin_knowledge(), public.admin_add_source(text, text, text, text, text), public.admin_delete_source(uuid),
  public.admin_decide_proposal(bigint, text, jsonb, text), public.program_changes()
  to authenticated;
