-- Workouts that a member's watch recorded, read by the phone app from Health Connect.
-- Heart rate is health data. The member agrees first, and taking that back deletes all of it.
create table public.watch_consent (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  consented_at timestamptz not null default now()
);

-- Lets watch_workouts point only at a workout of the same member.
alter table public.workouts add constraint workouts_id_and_member unique (id, user_id);

-- What the watch measured during one workout of the calendar.
create table public.watch_workouts (
  -- Made from the member and the record on the phone, so the same workout never comes in twice.
  id uuid primary key,
  -- Without a row in watch_consent the database takes nothing from a watch.
  user_id uuid not null default auth.uid() references public.watch_consent (user_id) on delete cascade,
  -- Empty once the member deleted the workout. The row stays, so the phone does not bring the workout back.
  workout_id uuid,
  started_at timestamptz not null check (started_at >= '2000-01-01'),
  ended_at timestamptz not null,
  -- The app the workout came from, such as com.huami.watch.hmwatchmanager.
  source text not null check (char_length(source) between 1 and 200),
  meters integer check (meters between 1 and 500000),
  steps integer check (steps between 1 and 200000),
  kcal integer check (kcal between 1 and 20000),
  -- Beats per minute, one number for each minute from the start. Empty where the watch has none.
  heart smallint[] check (cardinality(heart) between 1 and 600 and 25 <= all (heart) and 250 >= all (heart)),
  unique (user_id, started_at),
  foreign key (workout_id, user_id) references public.workouts (id, user_id) on delete set null (workout_id),
  check (ended_at > started_at and ended_at <= started_at + interval '24 hours')
);
create index watch_workouts_by_workout on public.watch_workouts (workout_id, user_id);

/* A deleted workout takes its measurements with it. Only its time stays. */
create function public.empty_watch_workout()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.workout_id is null then
    new.meters := null;
    new.steps := null;
    new.kcal := null;
    new.heart := null;
  end if;
  return new;
end;
$$;
revoke all on function public.empty_watch_workout() from public, anon, authenticated;
create trigger watch_workouts_empty before insert or update on public.watch_workouts for each row execute function public.empty_watch_workout();
create trigger watch_workouts_limit before insert on public.watch_workouts for each row execute function public.limit_own_rows('5000');

alter table public.watch_consent enable row level security;
alter table public.watch_workouts enable row level security;

create policy "Members read their own watch consent" on public.watch_consent
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members give their own watch consent" on public.watch_consent
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members take back their own watch consent" on public.watch_consent
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Members read their own watch workouts" on public.watch_workouts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members create their own watch workouts" on public.watch_workouts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members change their own watch workouts" on public.watch_workouts
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Only after the second step" on public.watch_consent
  as restrictive for all to authenticated using ((select public.second_step_done()));
create policy "Only after the second step" on public.watch_workouts
  as restrictive for all to authenticated using ((select public.second_step_done()));

-- user_id and the time of the consent are left out on purpose: the database fills them in.
-- Agreeing sends the id, because an insert needs at least one column. The policy only lets it be the member's own.
revoke all on public.watch_consent, public.watch_workouts from anon, authenticated;
grant select, delete, insert (user_id) on public.watch_consent to authenticated;
grant select,
  insert (id, workout_id, started_at, ended_at, source, meters, steps, kcal, heart),
  update (workout_id, meters, steps, kcal, heart)
  on public.watch_workouts to authenticated;
