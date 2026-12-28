-- Several own programs for each member, in folders, with plans over several weeks.
-- Next to them: the heaviest weights for one repetition, a competition, and exercises that members add themselves.
alter table public.own_programs
  add column id uuid not null default gen_random_uuid(),
  add column name text not null default '' check (char_length(name) <= 40),
  add column folder text not null default '' check (char_length(folder) <= 30),
  -- { phases: [{ kind, weeks, sets, reps, percent }], turns }, see src/lib/ownPlan.ts. Null repeats the same week.
  add column plan jsonb check (jsonb_typeof(plan) = 'object' and octet_length(plan::text) <= 5000),
  -- The day the member began the plan, on their own calendar.
  add column started_on date check (started_on >= '2000-01-01'),
  drop constraint own_programs_pkey,
  add primary key (id),
  alter column in_use set default false;
create index own_programs_user on public.own_programs (user_id);
create unique index own_programs_one_in_use on public.own_programs (user_id) where in_use;

revoke insert, update on public.own_programs from authenticated;
grant insert (name, folder, days, plan, started_on), update (name, folder, days, plan, started_on, in_use) on public.own_programs to authenticated;

-- Trains with one of the member's programs from now on, or with the one of the site when it is null.
-- Runs with the rights of the member, so it only reaches their own rows. A plan that never began starts on `today`.
create function public.use_own_program(program uuid, today date)
returns void
language plpgsql
set search_path = ''
as $$
begin
  update public.own_programs set in_use = false where in_use and id is distinct from program;
  update public.own_programs set in_use = true, started_on = coalesce(started_on, today) where id = program;
  if program is not null and not found then
    raise exception 'No such program' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.use_own_program(uuid, date) from public, anon;
grant execute on function public.use_own_program(uuid, date) to authenticated;

-- The heaviest weight for one repetition, as the member typed it. Without a row, the site estimates it from the workouts.
create table public.lift_maxes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exercise text not null check (char_length(exercise) between 1 and 60),
  kg numeric(5, 2) not null check (kg between 1 and 600),
  primary key (user_id, exercise)
);

-- One powerlifting competition at a time.
create table public.competitions (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  held_on date not null check (held_on >= '2000-01-01'),
  -- { squat: [{ kg, result }], bench: [], deadlift: [] }, see src/lib/powerlifting.ts
  attempts jsonb not null default '{}' check (jsonb_typeof(attempts) = 'object' and octet_length(attempts::text) <= 2000)
);

-- Exercises that members add. Taking one out only hides it, so the workouts with it keep their muscles.
create table public.own_exercises (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id ~ '^mine-[0-9a-f-]{36}$'),
  name text not null check (char_length(name) between 2 and 60),
  kind text not null check (kind in ('weight', 'reps', 'time')),
  tool text check (tool in ('barbell', 'dumbbell', 'machine')),
  per_side boolean not null default false,
  main text[] not null check (cardinality(main) between 1 and 3 and char_length(array_to_string(main, ' ')) <= 100),
  helping text[] not null default '{}' check (cardinality(helping) <= 5 and char_length(array_to_string(helping, ' ')) <= 100),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.lift_maxes enable row level security;
alter table public.competitions enable row level security;
alter table public.own_exercises enable row level security;

create policy "Members use their own maxes" on public.lift_maxes
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Members use their own competition" on public.competitions
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Members use their own exercises" on public.own_exercises
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- user_id is left out on purpose: the database fills it in.
revoke all on public.lift_maxes, public.competitions, public.own_exercises from anon, authenticated;
grant select, delete, insert (exercise, kg), update (exercise, kg) on public.lift_maxes to authenticated;
grant select, delete, insert (held_on, attempts), update (held_on, attempts) on public.competitions to authenticated;
grant select, insert (id, name, kind, tool, per_side, main, helping, hidden), update (id, name, kind, tool, per_side, main, helping, hidden) on public.own_exercises to authenticated;

-- Far more than anyone needs, so nobody can fill the database.
create function public.limit_own_rows()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing integer;
begin
  execute format('select count(*) from public.%I where user_id = $1', tg_table_name) into existing using new.user_id;
  if existing >= tg_argv[0]::integer then
    raise exception 'Too many rows' using errcode = '54000';
  end if;
  return new;
end;
$$;
revoke all on function public.limit_own_rows() from public, anon, authenticated;
create trigger own_programs_limit before insert on public.own_programs for each row execute function public.limit_own_rows('30');
create trigger own_exercises_limit before insert on public.own_exercises for each row execute function public.limit_own_rows('200');
create trigger lift_maxes_limit before insert on public.lift_maxes for each row execute function public.limit_own_rows('500');
