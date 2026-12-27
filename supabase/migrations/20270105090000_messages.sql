-- Messages between a member and the team. Each member has one conversation, and every admin can answer in it.
create table public.messages (
  -- Made on the sender's device, so sending again after a lost connection does not add the message twice.
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  from_team boolean not null,
  -- The admin who answered. Members only see that the answer is from Trupi365.
  admin_id uuid references auth.users (id) on delete set null,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  -- When the other side opened it.
  read_at timestamptz
);

create index messages_by_member on public.messages (user_id, created_at desc);
create index messages_unread on public.messages (user_id) where read_at is null;

alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;

create policy "Members read their own messages" on public.messages
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members delete their own messages" on public.messages
  for delete to authenticated using ((select auth.uid()) = user_id);
-- admin_id is left out on purpose. New messages only come in through the functions below.
grant select (id, user_id, from_team, body, created_at, read_at), delete on public.messages to authenticated;

/* A member writes to the team, at most 20 messages in 24 hours. */
create function public.send_message(message_id uuid, message text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Not allowed' using errcode = '42501'; end if;
  -- One at a time for each member, so the limit holds.
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  if exists (select 1 from public.messages where id = message_id and user_id = me) then return; end if;
  if (select count(*) from public.messages where user_id = me and not from_team and created_at > now() - interval '24 hours') >= 20 then
    raise exception 'Too many messages' using errcode = 'P0001', hint = 'too_many_messages';
  end if;
  insert into public.messages (id, user_id, from_team, body) values (message_id, me, false, btrim(message));
end;
$$;

/* The member has seen the answers. */
create function public.read_answers()
returns void language sql security definer set search_path = ''
as $$ update public.messages set read_at = now() where user_id = auth.uid() and from_team and read_at is null $$;

/* What waits to be read: answers for the member, and for admins how many members wrote. */
create function public.new_messages()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'answers', (select count(*) from public.messages where user_id = auth.uid() and from_team and read_at is null),
    'members', case when public.my_admin_role() is null then 0
      else (select count(distinct user_id) from public.messages where not from_team and read_at is null) end
  )
$$;

/* The conversations, the newest first, each with its last message. */
create function public.admin_conversations(first_row int default 0, max_rows int default 25)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return (
    with last as (
      select distinct on (m.user_id) m.user_id, m.body, m.from_team, m.created_at
      from public.messages m order by m.user_id, m.created_at desc, m.id
    )
    select jsonb_build_object(
      'total', (select count(*) from last),
      'conversations', coalesce((
        select jsonb_agg(to_jsonb(page) order by page.created_at desc, page.member_id)
        from (
          select l.user_id as member_id, p.first_name, u.email, left(l.body, 160) as body, l.from_team, l.created_at,
            exists (select 1 from public.messages n where n.user_id = l.user_id and not n.from_team and n.read_at is null) as is_new
          from last l join auth.users u on u.id = l.user_id left join public.profiles p on p.user_id = l.user_id
          order by l.created_at desc, l.user_id offset greatest(first_row, 0) limit least(greatest(max_rows, 1), 100)
        ) page
      ), '[]')
    )
  );
end;
$$;

/* One conversation, or null without that member. Opening it marks the member's messages as read. */
create function public.admin_conversation(member uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.messages set read_at = now() where user_id = member and not from_team and read_at is null;
  return (
    select jsonb_build_object(
      'first_name', (select p.first_name from public.profiles p where p.user_id = u.id),
      'email', u.email,
      'messages', coalesce((
        select jsonb_agg(jsonb_build_object('id', m.id, 'from_team', m.from_team, 'body', m.body, 'created_at', m.created_at, 'read_at', m.read_at) order by m.created_at, m.id)
        from public.messages m where m.user_id = u.id
      ), '[]')
    )
    from auth.users u where u.id = member
  );
end;
$$;

create function public.admin_answer(member uuid, message_id uuid, message text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  insert into public.messages (id, user_id, from_team, admin_id, body) values (message_id, member, true, auth.uid(), btrim(message))
    on conflict (id) do nothing;
  if not found then return; end if;
  insert into public.admin_log (admin_id, action, member_id) values (auth.uid(), 'answer', member);
end;
$$;

alter table public.admin_log
  drop constraint admin_log_action_check,
  add constraint admin_log_action_check
    check (action in ('block', 'unblock', 'delete', 'make_admin', 'remove_admin', 'exercise', 'announcement', 'approve', 'unapprove',
      'add_source', 'delete_source', 'approve_proposal', 'decline_proposal', 'comment_proposal', 'reopen_proposal', 'texts', 'answer'));

revoke execute on function
  public.send_message(uuid, text), public.read_answers(), public.new_messages(),
  public.admin_conversations(int, int), public.admin_conversation(uuid), public.admin_answer(uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function
  public.send_message(uuid, text), public.read_answers(), public.new_messages(),
  public.admin_conversations(int, int), public.admin_conversation(uuid), public.admin_answer(uuid, uuid, text)
  to authenticated;
