-- Sleep notes are personal health data. The member agrees first, and taking that back deletes every note.
create table public.sleep_consent (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  consented_at timestamptz not null default now()
);

create table public.sleep_notes (
  -- Made on the member's device, so saving again after a lost connection does not add the note twice.
  id uuid primary key,
  -- Without a row in sleep_consent the database takes no notes.
  user_id uuid not null default auth.uid() references public.sleep_consent (user_id) on delete cascade,
  kind text not null check (kind in ('night', 'nap')),
  -- The time on the member's own clock, without a time zone: what counts is when they went to bed where they were.
  started_at timestamp not null check (started_at >= '2000-01-01'),
  ended_at timestamp not null,
  -- The day the member woke up. A night belongs to this day.
  woke_on date not null generated always as (ended_at::date) stored,
  feeling text check (feeling in ('good', 'okay', 'bad')),
  -- Falling asleep took long.
  slow_start boolean not null default false,
  created_at timestamptz not null default now(),
  check (ended_at > started_at and ended_at <= started_at + interval '24 hours')
);

create index sleep_notes_by_member on public.sleep_notes (user_id, ended_at desc);
create unique index sleep_notes_one_night on public.sleep_notes (user_id, woke_on) where kind = 'night';

alter table public.sleep_consent enable row level security;
alter table public.sleep_notes enable row level security;

create policy "Members read their own sleep consent" on public.sleep_consent
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members give their own sleep consent" on public.sleep_consent
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members take back their own sleep consent" on public.sleep_consent
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Members read their own sleep notes" on public.sleep_notes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members create their own sleep notes" on public.sleep_notes
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members change their own sleep notes" on public.sleep_notes
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Members delete their own sleep notes" on public.sleep_notes
  for delete to authenticated using ((select auth.uid()) = user_id);

-- user_id and the timestamps are left out on purpose: the database fills them in.
-- Agreeing sends the id, because an insert needs at least one column. The policy only lets it be the member's own.
revoke all on public.sleep_consent, public.sleep_notes from anon, authenticated;
grant select, delete, insert (user_id) on public.sleep_consent to authenticated;
grant select, delete,
  insert (id, kind, started_at, ended_at, feeling, slow_start),
  update (id, kind, started_at, ended_at, feeling, slow_start)
  on public.sleep_notes to authenticated;
