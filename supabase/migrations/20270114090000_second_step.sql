-- Every member can turn on a second step at sign-in: a code from an app on their phone.
-- Whoever turned it on is only let in with the code, so a stolen password opens nothing.

/* True, or an error for a session that still owes the code. The page reads the hint and asks for it. */
create function public.second_step_done()
returns boolean language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.jwt() ->> 'aal' is distinct from 'aal2'
    and exists (select 1 from auth.mfa_factors where user_id = auth.uid() and status = 'verified') then
    raise exception 'Code needed' using errcode = '42501', hint = 'second_step';
  end if;
  return true;
end;
$$;
revoke execute on function public.second_step_done() from public, anon, authenticated;
grant execute on function public.second_step_done() to authenticated;

-- Every table with rows of members. The policies that are there still decide which rows.
do $$
declare
  name text;
begin
  foreach name in array array['profiles', 'health_answers', 'workouts', 'own_programs', 'sleep_consent', 'sleep_notes', 'weight_notes',
    'fitness_tests', 'messages', 'measurement_consent', 'measurements', 'lift_maxes', 'competitions', 'own_exercises'] loop
    execute format('create policy "Only after the second step" on public.%I as restrictive for all to authenticated using ((select public.second_step_done()))', name);
  end loop;
end;
$$;

-- These functions pass by the policies, so they ask themselves.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  perform public.second_step_done();
  delete from auth.users where id = auth.uid();
end;
$$;

create or replace function public.reset_my_answers()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  perform public.second_step_done();
  update public.own_programs set in_use = false where user_id = auth.uid();
  delete from public.health_answers where user_id = auth.uid();
  delete from public.profiles where user_id = auth.uid();
end;
$$;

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
  -- One at a time for each member, so the limit holds.
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  if exists (select 1 from public.messages where id = message_id and user_id = me) then return; end if;
  delete from public.message_times where user_id = me and sent_at <= now() - interval '24 hours';
  if (select count(*) from public.message_times where user_id = me) >= 20 then
    raise exception 'Too many messages' using errcode = 'P0001', hint = 'too_many_messages';
  end if;
  insert into public.messages (id, user_id, from_team, body) values (message_id, me, false, btrim(message));
  insert into public.message_times (user_id) values (me);
end;
$$;

create or replace function public.read_answers()
returns void language sql security definer set search_path = ''
as $$
  select public.second_step_done();
  update public.messages set read_at = now() where user_id = auth.uid() and from_team and read_at is null;
$$;

create or replace function public.new_messages()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select public.second_step_done();
  select jsonb_build_object(
    'answers', (select count(*) from public.messages where user_id = auth.uid() and from_team and read_at is null),
    'members', case when public.my_admin_role() is null then 0
      else (select count(distinct user_id) from public.messages where not from_team and read_at is null) end
  );
$$;

/* Also says whether the member turned on the second step. */
create or replace function public.admin_member(member uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return (
    select jsonb_build_object(
      'id', u.id, 'email', u.email, 'created_at', u.created_at,
      'confirmed', u.email_confirmed_at is not null,
      'blocked', coalesce(u.banned_until > now(), false),
      'role', (select a.role from public.admins a where a.user_id = u.id),
      'second_step', exists (select 1 from auth.mfa_factors f where f.user_id = u.id and f.status = 'verified'),
      'profile', (
        select jsonb_build_object('first_name', p.first_name, 'sport', p.sport, 'goal', p.goal, 'target_date', p.target_date,
          'level', p.level, 'place', p.place, 'days_per_week', p.days_per_week, 'minutes', p.minutes)
        from public.profiles p where p.user_id = u.id
      ),
      'workout_count', (select count(*) from public.workouts w where w.user_id = u.id),
      'workouts', coalesce((
        select jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name, 'performed_on', w.performed_on, 'minutes', w.minutes) order by w.performed_on desc, w.created_at desc)
        from (select * from public.workouts where user_id = u.id order by performed_on desc, created_at desc limit 10) w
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
      'add_source', 'delete_source', 'approve_proposal', 'decline_proposal', 'comment_proposal', 'reopen_proposal', 'texts', 'answer', 'build_idea', 'remove_second_step'));

/* For a member who lost their phone. They sign in without a code again, and can turn it on with the new phone. */
create function public.admin_remove_second_step(member uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin(super_only => true);
  delete from auth.mfa_factors where user_id = member;
  if not found then return; end if;
  insert into public.admin_log (admin_id, action, member_id) values (auth.uid(), 'remove_second_step', member);
end;
$$;
revoke execute on function public.admin_remove_second_step(uuid) from public, anon, authenticated;
grant execute on function public.admin_remove_second_step(uuid) to authenticated;
