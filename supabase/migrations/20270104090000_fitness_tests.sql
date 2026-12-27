-- The optional test members do alone at home. One result a day at most, and everything they skipped stays empty.
create table public.fitness_tests (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- The day on the member's own calendar, which can be a day ahead of the database.
  taken_on date not null default current_date check (taken_on >= '2026-12-01'),
  push_kind text check (push_kind in ('wall', 'incline', 'knee', 'full')),
  push_count smallint check (push_count between 0 and 200),
  chair_count smallint check (chair_count between 0 and 100),
  plank_seconds smallint check (plank_seconds between 0 and 120),
  waist_cm numeric(4, 1) check (waist_cm between 40 and 250),
  pulse smallint check (pulse between 30 and 230),
  -- The page asks for consent before the first test. Deleting every test takes it back.
  consented_at timestamptz not null default now(),
  primary key (user_id, taken_on),
  check ((push_kind is null) = (push_count is null)),
  check (num_nonnulls(push_count, chair_count, plank_seconds, waist_cm, pulse) > 0)
);

alter table public.fitness_tests enable row level security;

create policy "Members read their own tests" on public.fitness_tests
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members create their own tests" on public.fitness_tests
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members change their own tests" on public.fitness_tests
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Members delete their own tests" on public.fitness_tests
  for delete to authenticated using ((select auth.uid()) = user_id);

-- user_id and consented_at are left out on purpose: the database fills them in.
revoke all on public.fitness_tests from anon, authenticated;
grant select, delete,
  insert (taken_on, push_kind, push_count, chair_count, plank_seconds, waist_cm, pulse),
  update (taken_on, push_kind, push_count, chair_count, plank_seconds, waist_cm, pulse)
  on public.fitness_tests to authenticated;

-- The kind of push-up the program starts with after the test. Empty for members who never did it.
alter table public.profiles add column push_start text check (push_start in ('wall', 'knee', 'full'));
grant insert (push_start), update (push_start) on public.profiles to authenticated;
