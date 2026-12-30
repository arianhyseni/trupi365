-- An admin can stop the messages of one member, who keeps the account and everything else. And everyone writes at most 5 messages in 24 hours.

-- Who can't write to the team now. Deleting the conversation does not change it.
create table public.message_stops (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stopped_at timestamptz not null default now()
);
alter table public.message_stops enable row level security;
revoke all on public.message_stops from anon, authenticated;
create policy "Members see whether their messages are stopped" on public.message_stops
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Only after the second step" on public.message_stops
  as restrictive for all to authenticated using ((select public.second_step_done()));
grant select (user_id) on public.message_stops to authenticated;

/* A member writes to the team, at most 5 messages in 24 hours, unless an admin stopped it. */
create or replace function public.send_message(message_id uuid, message text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null or exists (select 1 from auth.users where id = me and banned_until > now()) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  perform public.second_step_done();
  if exists (select 1 from public.message_stops where user_id = me) then
    raise exception 'Messages stopped' using errcode = 'P0001', hint = 'messages_stopped';
  end if;
  -- One at a time for each member, so the limit holds.
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  if exists (select 1 from public.messages where id = message_id and user_id = me) then return; end if;
  delete from public.message_times where user_id = me and sent_at <= now() - interval '24 hours';
  if (select count(*) from public.message_times where user_id = me) >= 5 then
    raise exception 'Too many messages' using errcode = 'P0001', hint = 'too_many_messages';
  end if;
  insert into public.messages (id, user_id, from_team, body) values (message_id, me, false, btrim(message));
  insert into public.message_times (user_id) values (me);
end;
$$;

/* Any admin stops the messages of a member, or allows them again. */
create function public.admin_stop_messages(member uuid, stopped boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  if stopped then
    insert into public.message_stops (user_id) select id from auth.users where id = member on conflict (user_id) do nothing;
  else
    delete from public.message_stops where user_id = member;
  end if;
  if not found then return; end if;
  insert into public.admin_log (admin_id, action, member_id) values (auth.uid(), case when stopped then 'stop_messages' else 'allow_messages' end, member);
end;
$$;
revoke execute on function public.admin_stop_messages(uuid, boolean) from public, anon, authenticated;
grant execute on function public.admin_stop_messages(uuid, boolean) to authenticated;

-- Both now also say whether the member's messages are stopped.
create or replace function public.admin_conversations(first_row int default 0, max_rows int default 25)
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
            exists (select 1 from public.messages n where n.user_id = l.user_id and not n.from_team and n.read_at is null) as is_new,
            exists (select 1 from public.message_stops s where s.user_id = l.user_id) as stopped
          from last l join auth.users u on u.id = l.user_id left join public.profiles p on p.user_id = l.user_id
          order by l.created_at desc, l.user_id offset greatest(first_row, 0) limit least(greatest(max_rows, 1), 100)
        ) page
      ), '[]')
    )
  );
end;
$$;

create or replace function public.admin_conversation(member uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.messages set read_at = now() where user_id = member and not from_team and read_at is null;
  return (
    select jsonb_build_object(
      'first_name', (select p.first_name from public.profiles p where p.user_id = u.id),
      'email', u.email,
      'stopped', exists (select 1 from public.message_stops s where s.user_id = u.id),
      'messages', coalesce((
        select jsonb_agg(jsonb_build_object('id', m.id, 'from_team', m.from_team, 'body', m.body, 'created_at', m.created_at, 'read_at', m.read_at) order by m.created_at, m.id)
        from public.messages m where m.user_id = u.id
      ), '[]')
    )
    from auth.users u where u.id = member
  );
end;
$$;

alter table public.admin_log
  drop constraint admin_log_action_check,
  add constraint admin_log_action_check
    check (action in ('block', 'unblock', 'delete', 'make_admin', 'remove_admin', 'exercise', 'announcement', 'approve', 'unapprove',
      'add_source', 'delete_source', 'approve_proposal', 'decline_proposal', 'comment_proposal', 'reopen_proposal', 'texts', 'answer', 'build_idea', 'remove_second_step',
      'stop_messages', 'allow_messages'));
