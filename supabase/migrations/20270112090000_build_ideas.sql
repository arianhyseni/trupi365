-- The super admin starts the building of an accepted idea with a button. The function build-idea tells Claude,
-- and the page follows the pull request on GitHub until it is live.
alter table public.proposals
  add column build_started_at timestamptz,
  -- The conversation where Claude builds it.
  add column build_url text check (build_url ~ '^https://claude\.ai/' and char_length(build_url) <= 300),
  -- The number of the pull request, once there is something to look at.
  add column build_pr integer check (build_pr > 0),
  add check (build_started_at is null or kind = 'option'),
  add check (build_started_at is not null or (build_url is null and build_pr is null));

alter table public.admin_log
  drop constraint admin_log_action_check,
  add constraint admin_log_action_check
    check (action in ('block', 'unblock', 'delete', 'make_admin', 'remove_admin', 'exercise', 'announcement', 'approve', 'unapprove',
      'add_source', 'delete_source', 'approve_proposal', 'decline_proposal', 'comment_proposal', 'reopen_proposal', 'texts', 'answer', 'build_idea'));

/* Answers what Claude has to know, and only once: two presses never start two builds.
   Without a pull request after six hours, something went wrong and it can be started again. */
create function public.admin_start_build(proposal bigint)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  idea jsonb;
begin
  perform public.require_admin(super_only => true);
  update public.proposals p set build_started_at = now(), build_url = null
    where p.id = proposal and p.kind = 'option' and p.status = 'approved' and p.built_at is null and p.build_pr is null
      and (p.build_started_at is null or p.build_started_at < now() - interval '6 hours')
    returning jsonb_build_object('id', p.id, 'title', p.title, 'reason', p.reason, 'audience', p.audience, 'origin', p.origin, 'comment', p.comment) into idea;
  if idea is null then return null; end if;
  insert into public.admin_log (admin_id, action) values (auth.uid(), 'build_idea');
  return idea;
end;
$$;

/* started: Claude has it, with the address of the conversation. ready: there is a pull request. live: it is merged.
   stopped: Claude never got it, or the pull request was closed, so it waits again. */
create function public.admin_save_build(proposal bigint, step text, address text default null, pr integer default null)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin(super_only => true);
  if step not in ('started', 'ready', 'live', 'stopped') then raise exception 'Unknown step' using errcode = '22023'; end if;
  update public.proposals p set
    build_started_at = case when step = 'stopped' then null else p.build_started_at end,
    build_url = case step when 'stopped' then null when 'started' then address else p.build_url end,
    build_pr = case when step = 'stopped' then null else coalesce(pr, p.build_pr) end,
    built_at = case when step = 'live' then now() else null end
    where p.id = proposal and p.build_started_at is not null and p.built_at is null;
end;
$$;

/* While Claude builds an idea, its decision can't change. */
create or replace function public.admin_decide_proposal(proposal bigint, decision text, new_value jsonb default null, new_comment text default null)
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
    where p.id = proposal and p.status <> decision and p.build_started_at is null;
  if not found then return; end if;
  insert into public.admin_log (admin_id, action) values (auth.uid(),
    case decision when 'approved' then 'approve_proposal' when 'declined' then 'decline_proposal' when 'commented' then 'comment_proposal' else 'reopen_proposal' end);
end;
$$;

/* The page also shows how long Claude has been reading. */
create or replace function public.admin_knowledge()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return jsonb_build_object(
    'sources', (
      select coalesce(jsonb_agg(to_jsonb(s) || jsonb_build_object(
        'proposals', (select count(*) from public.proposals p where p.source_id = s.id),
        'reading', (
          select jsonb_build_object('finished', r.finished_at is not null, 'started_at', r.started_at, 'error', r.error)
          from public.knowledge_readings r where r.source_id = s.id order by r.started_at desc limit 1
        )
      ) order by s.created_at desc, s.id), '[]')
      from public.knowledge_sources s
    ),
    'proposals', (select coalesce(jsonb_agg(to_jsonb(p) order by p.id desc), '[]') from public.proposals p),
    'spent', public.reading_spent(),
    'limit', public.reading_limit()
  );
end;
$$;

revoke execute on function public.admin_start_build(bigint), public.admin_save_build(bigint, text, text, integer) from public, anon, authenticated;
grant execute on function public.admin_start_build(bigint), public.admin_save_build(bigint, text, text, integer) to authenticated;
