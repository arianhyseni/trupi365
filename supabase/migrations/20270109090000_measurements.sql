-- Body measurements are private. The member agrees first, and taking that back deletes every one of them.
create table public.measurement_consent (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  consented_at timestamptz not null default now()
);

-- One number for each part of the body and day.
create table public.measurements (
  -- Without a row in measurement_consent the database takes no measurements.
  user_id uuid not null default auth.uid() references public.measurement_consent (user_id) on delete cascade,
  part text not null check (part in ('waist', 'hips', 'chest', 'arm', 'thigh', 'calf')),
  -- The day on the member's own calendar, which can be a day ahead of the database.
  measured_on date not null default current_date check (measured_on >= '2000-01-01'),
  cm numeric(4, 1) not null check (cm between 10 and 250),
  primary key (user_id, part, measured_on)
);

alter table public.measurement_consent enable row level security;
alter table public.measurements enable row level security;

create policy "Members read their own measurement consent" on public.measurement_consent
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members give their own measurement consent" on public.measurement_consent
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members take back their own measurement consent" on public.measurement_consent
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Members read their own measurements" on public.measurements
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members create their own measurements" on public.measurements
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members change their own measurements" on public.measurements
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Members delete their own measurements" on public.measurements
  for delete to authenticated using ((select auth.uid()) = user_id);

-- user_id and the time of the consent are left out on purpose: the database fills them in.
-- Agreeing sends the id, because an insert needs at least one column. The policy only lets it be the member's own.
revoke all on public.measurement_consent, public.measurements from anon, authenticated;
grant select, delete, insert (user_id) on public.measurement_consent to authenticated;
grant select, delete, insert (part, measured_on, cm), update (part, measured_on, cm) on public.measurements to authenticated;
