-- The workouts a member has done, with the results of every set.
-- One row per workout: the site always reads and saves a whole workout at once.
create table public.workouts (
  -- Made on the member's device, so saving again after a lost connection does not add the workout twice.
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  performed_on date not null check (performed_on >= '2000-01-01'),
  minutes smallint check (minutes between 1 and 600),
  -- [{ id, name, kind, perSide, sets: [{ kg, reps, seconds, meters }] }]
  exercises jsonb not null check (jsonb_typeof(exercises) = 'array' and octet_length(exercises::text) <= 50000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index workouts_by_member on public.workouts (user_id, performed_on desc, created_at desc);

create trigger workouts_updated_at before update on public.workouts
  for each row execute function public.set_updated_at();

alter table public.workouts enable row level security;

create policy "Members read their own workouts" on public.workouts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members create their own workouts" on public.workouts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members change their own workouts" on public.workouts
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Members delete their own workouts" on public.workouts
  for delete to authenticated using ((select auth.uid()) = user_id);

-- user_id and the timestamps are left out on purpose: the database fills them in.
revoke all on public.workouts from anon, authenticated;
grant select, delete,
  insert (id, name, performed_on, minutes, exercises),
  update (id, name, performed_on, minutes, exercises)
  on public.workouts to authenticated;
