-- The admin panel: who may use it, what they can see and change, and a log of what they did.
-- Health answers are left out on purpose. Members agreed to them for their own program only.
-- The first super admin is added by hand, see the README. No address belongs in this file.

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('super', 'admin')),
  created_at timestamptz not null default now()
);

create table public.admin_log (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users (id) on delete set null,
  action text not null check (action in ('block', 'unblock', 'delete', 'make_admin', 'remove_admin', 'exercise', 'announcement')),
  -- No name or email: a deleted member must not live on in the log.
  member_id uuid,
  exercise_id text,
  created_at timestamptz not null default now()
);

-- What the trainer changed in the exercises. Empty fields keep the text that is in the code.
create table public.exercise_edits (
  exercise_id text primary key check (exercise_id ~ '^[A-Za-z]{1,40}$'),
  name text check (char_length(btrim(name)) between 1 and 120),
  english text check (char_length(btrim(english)) between 1 and 120),
  -- One step per line.
  steps text check (char_length(btrim(steps)) between 1 and 4000),
  hidden boolean not null default false,
  approved boolean not null default false,
  updated_at timestamptz not null default now()
);

-- One message for all members. There is never more than one row.
create table public.announcement (
  id boolean primary key default true check (id),
  text text not null check (char_length(btrim(text)) between 1 and 500),
  active boolean not null,
  -- The last day it is shown.
  ends_on date,
  updated_at timestamptz not null default now()
);

alter table public.admins enable row level security;
alter table public.admin_log enable row level security;
alter table public.exercise_edits enable row level security;
alter table public.announcement enable row level security;
revoke all on public.admins, public.admin_log, public.exercise_edits, public.announcement from anon, authenticated;

create function public.local_today()
returns date language sql stable set search_path = ''
as $$ select (now() at time zone 'Europe/Tirane')::date $$;

/* The role of the signed-in member, or null. A blocked admin has none. */
create function public.my_admin_role()
returns text language sql stable security definer set search_path = ''
as $$
  select a.role from public.admins a join auth.users u on u.id = a.user_id
  where a.user_id = auth.uid() and (u.banned_until is null or u.banned_until <= now())
$$;

/* Every admin function starts with this. */
create function public.require_admin(super_only boolean default false)
returns void language plpgsql stable set search_path = ''
as $$
declare
  role text := public.my_admin_role();
begin
  if role is null or (super_only and role <> 'super') then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
end;
$$;

create policy "Everyone reads the exercise changes" on public.exercise_edits
  for select to anon, authenticated using (true);
grant select on public.exercise_edits to anon, authenticated;

/* The message for members, or null when there is none to show today. */
create function public.current_announcement()
returns text language sql stable security definer set search_path = ''
as $$ select text from public.announcement where active and (ends_on is null or ends_on >= public.local_today()) $$;

create function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  today date := public.local_today();
  this_week date := date_trunc('week', today)::date;
begin
  perform public.require_admin();
  return jsonb_build_object(
    'members', (select count(*) from auth.users),
    'new_members', (select count(*) from auth.users where (created_at at time zone 'Europe/Tirane')::date > today - 7),
    'with_profile', (select count(*) from public.profiles),
    'trained', (select count(distinct user_id) from public.workouts where performed_on > today - 7 and performed_on <= today),
    'workouts', (select count(*) from public.workouts where performed_on > today - 7 and performed_on <= today),
    'blocked', (select count(*) from auth.users where banned_until > now()),
    'sports', (select coalesce(jsonb_object_agg(sport, n), '{}') from (select sport, count(*) n from public.profiles where sport is not null group by sport) s),
    'goals', (select coalesce(jsonb_object_agg(goal, n), '{}') from (select goal, count(*) n from public.profiles group by goal) s),
    'places', (select coalesce(jsonb_object_agg(place, n), '{}') from (select place, count(*) n from public.profiles group by place) s),
    -- The last eight weeks, oldest first, also those without anyone.
    'weeks', (
      select jsonb_agg(jsonb_build_object(
        'start', w.start,
        'members', (select count(*) from auth.users u where date_trunc('week', u.created_at at time zone 'Europe/Tirane')::date = w.start),
        'workouts', (select count(*) from public.workouts k where date_trunc('week', k.performed_on)::date = w.start)
      ) order by w.start)
      from (select this_week - 7 * i as start from generate_series(0, 7) i) w
    )
  );
end;
$$;

/* Newest first. The state is all, unfinished (no answers yet), active (trained in the last 7 days) or blocked. */
create function public.admin_members(search text default '', in_sport text default null, state text default 'all', first_row int default 0, max_rows int default 25)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  wanted text := lower(btrim(coalesce(search, '')));
begin
  perform public.require_admin();
  return (
    with found as (
      select u.id, u.email, u.created_at, p.first_name, p.sport, a.role,
        coalesce(u.banned_until > now(), false) as blocked,
        w.last_workout, coalesce(w.workouts, 0) as workouts
      from auth.users u
      left join public.profiles p on p.user_id = u.id
      left join public.admins a on a.user_id = u.id
      left join (select user_id, max(performed_on) last_workout, count(*) workouts from public.workouts group by user_id) w on w.user_id = u.id
      where (wanted = '' or strpos(lower(coalesce(u.email, '')), wanted) > 0 or strpos(lower(coalesce(p.first_name, '')), wanted) > 0)
        and (in_sport is null or p.sport = in_sport)
        and case state
          when 'unfinished' then p.user_id is null
          when 'active' then w.last_workout > public.local_today() - 7
          when 'blocked' then u.banned_until > now()
          else true
        end
    )
    select jsonb_build_object(
      'total', (select count(*) from found),
      'members', coalesce((
        select jsonb_agg(to_jsonb(page) order by page.created_at desc, page.id)
        from (select * from found order by created_at desc, id offset greatest(first_row, 0) limit least(greatest(max_rows, 1), 500)) page
      ), '[]')
    )
  );
end;
$$;

/* One member, or null. The results of their workouts are left out. */
create function public.admin_member(member uuid)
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

/* A blocked member can't sign in or stay signed in. Their data is kept. */
create function public.admin_set_blocked(member uuid, blocked boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  -- An admin first loses the role, which only the super admin can take away.
  if exists (select 1 from public.admins where user_id = member) then
    raise exception 'Admins can not be blocked' using errcode = '42501';
  end if;
  update auth.users set banned_until = case when blocked then now() + interval '100 years' end where id = member;
  if not found then return; end if;
  if blocked then delete from auth.sessions where user_id = member; end if;
  insert into public.admin_log (admin_id, action, member_id) values (auth.uid(), case when blocked then 'block' else 'unblock' end, member);
end;
$$;

create function public.admin_delete_member(member uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin(super_only => true);
  if exists (select 1 from public.admins where user_id = member) then
    raise exception 'Admins can not be deleted' using errcode = '42501';
  end if;
  delete from auth.users where id = member;
  if not found then return; end if;
  insert into public.admin_log (admin_id, action, member_id) values (auth.uid(), 'delete', member);
end;
$$;

/* Super admins are only added and removed by hand in the database. */
create function public.admin_set_admin(member uuid, make_admin boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin(super_only => true);
  if make_admin then
    insert into public.admins (user_id, role)
      select id, 'admin' from auth.users
      where id = member and email_confirmed_at is not null and (banned_until is null or banned_until <= now())
      on conflict (user_id) do nothing;
  else
    delete from public.admins where user_id = member and role = 'admin';
  end if;
  if not found then return; end if;
  insert into public.admin_log (admin_id, action, member_id) values (auth.uid(), case when make_admin then 'make_admin' else 'remove_admin' end, member);
end;
$$;

create function public.admin_list_admins()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return (
    select coalesce(jsonb_agg(jsonb_build_object('id', a.user_id, 'email', u.email, 'first_name', p.first_name, 'role', a.role, 'created_at', a.created_at) order by a.role desc, a.created_at), '[]')
    from public.admins a join auth.users u on u.id = a.user_id left join public.profiles p on p.user_id = a.user_id
  );
end;
$$;

create function public.admin_save_exercise(id text, new_name text, new_english text, new_steps text, is_hidden boolean, is_approved boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  insert into public.exercise_edits (exercise_id, name, english, steps, hidden, approved)
    values (id, nullif(btrim(new_name), ''), nullif(btrim(new_english), ''), nullif(btrim(new_steps), ''), is_hidden, is_approved)
    on conflict (exercise_id) do update set name = excluded.name, english = excluded.english, steps = excluded.steps,
      hidden = excluded.hidden, approved = excluded.approved, updated_at = now();
  insert into public.admin_log (admin_id, action, exercise_id) values (auth.uid(), 'exercise', id);
end;
$$;

/* The message as it was last saved, also while it is off. Null when there never was one. */
create function public.admin_announcement()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return (select jsonb_build_object('text', text, 'active', active, 'ends_on', ends_on) from public.announcement);
end;
$$;

create function public.admin_save_announcement(new_text text, is_active boolean, last_day date)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  insert into public.announcement (text, active, ends_on) values (btrim(new_text), is_active, last_day)
    on conflict (id) do update set text = excluded.text, active = excluded.active, ends_on = excluded.ends_on, updated_at = now();
  insert into public.admin_log (admin_id, action) values (auth.uid(), 'announcement');
end;
$$;

/* The last 200 changes, newest first. Names come from the accounts that still exist. */
create function public.admin_list_log()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return (
    select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'action', l.action, 'created_at', l.created_at, 'exercise_id', l.exercise_id,
      'admin', a.email, 'member_id', m.id, 'member', m.email) order by l.id desc), '[]')
    from (select * from public.admin_log order by id desc limit 200) l
    left join auth.users a on a.id = l.admin_id left join auth.users m on m.id = l.member_id
  );
end;
$$;

revoke execute on function
  public.local_today(), public.my_admin_role(), public.current_announcement(), public.admin_announcement(), public.require_admin(boolean), public.admin_overview(), public.admin_members(text, text, text, int, int),
  public.admin_member(uuid), public.admin_set_blocked(uuid, boolean), public.admin_delete_member(uuid), public.admin_set_admin(uuid, boolean),
  public.admin_list_admins(), public.admin_save_exercise(text, text, text, text, boolean, boolean),
  public.admin_save_announcement(text, boolean, date), public.admin_list_log()
  from public, anon, authenticated;
grant execute on function
  public.my_admin_role(), public.current_announcement(), public.admin_announcement(), public.admin_overview(), public.admin_members(text, text, text, int, int),
  public.admin_member(uuid), public.admin_set_blocked(uuid, boolean), public.admin_delete_member(uuid), public.admin_set_admin(uuid, boolean),
  public.admin_list_admins(), public.admin_save_exercise(text, text, text, text, boolean, boolean),
  public.admin_save_announcement(text, boolean, date), public.admin_list_log()
  to authenticated;
