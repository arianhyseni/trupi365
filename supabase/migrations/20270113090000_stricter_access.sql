-- The admin panel asks for a second step at sign-in: a code from an app on the phone. A stolen password is then not enough.
-- Next to it: limits that hold, so no account can fill the database or flood the messages.

/* The role of the signed-in member, or null. A blocked admin has none, and neither has one who did not enter the code yet.
   Every admin function, the files of "Njohuritë" and the Edge Functions ask this. */
create or replace function public.my_admin_role()
returns text language sql stable security definer set search_path = ''
as $$
  select a.role from public.admins a join auth.users u on u.id = a.user_id
  where a.user_id = auth.uid() and (u.banned_until is null or u.banned_until <= now()) and auth.jwt() ->> 'aal' = 'aal2'
$$;

/* The role also before the code. It opens nothing: the page only needs it to ask for the code. */
create function public.my_admin_account()
returns text language sql stable security definer set search_path = ''
as $$
  select a.role from public.admins a join auth.users u on u.id = a.user_id
  where a.user_id = auth.uid() and (u.banned_until is null or u.banned_until <= now())
$$;
revoke execute on function public.my_admin_account() from public, anon, authenticated;
grant execute on function public.my_admin_account() to authenticated;

-- When each member wrote. Deleting messages does not touch it, so the daily limit holds. Only send_message reads and writes it.
create table public.message_times (
  user_id uuid not null references auth.users (id) on delete cascade,
  sent_at timestamptz not null default now()
);
create index message_times_by_member on public.message_times (user_id, sent_at);
alter table public.message_times enable row level security;
revoke all on public.message_times from anon, authenticated;
insert into public.message_times (user_id, sent_at)
  select user_id, created_at from public.messages where not from_team and created_at > now() - interval '24 hours';

/* A member writes to the team, at most 20 messages in 24 hours. */
create or replace function public.send_message(message_id uuid, message text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null or exists (select 1 from auth.users where id = me and banned_until > now()) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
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

-- Far more than anyone needs, so nobody can fill the database.
create trigger workouts_limit before insert on public.workouts for each row execute function public.limit_own_rows('5000');
create trigger weight_notes_limit before insert on public.weight_notes for each row execute function public.limit_own_rows('5000');
create trigger sleep_notes_limit before insert on public.sleep_notes for each row execute function public.limit_own_rows('10000');
create trigger fitness_tests_limit before insert on public.fitness_tests for each row execute function public.limit_own_rows('2000');
create trigger measurements_limit before insert on public.measurements for each row execute function public.limit_own_rows('10000');

/* All workouts of a member together take at most 20 MB. A usual one takes about 2 KB. */
create function public.limit_workout_size()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select coalesce(sum(pg_column_size(exercises)), 0) from public.workouts where user_id = new.user_id and id <> new.id)
    + octet_length(new.exercises::text) > 20000000 then
    raise exception 'Too much data' using errcode = '54000';
  end if;
  return new;
end;
$$;
revoke all on function public.limit_workout_size() from public, anon, authenticated;
create trigger workouts_size before insert or update of exercises on public.workouts for each row execute function public.limit_workout_size();
