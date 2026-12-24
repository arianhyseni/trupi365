-- Accounts: what a member tells us about their training and their health.
-- Members can only reach their own rows. Visitors without an account reach nothing.

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  first_name text not null check (char_length(btrim(first_name)) between 1 and 60),
  sex text not null check (sex in ('f', 'm')),
  goal text not null check (goal in ('fitness', 'weight', 'strength', 'muscle', 'swim')),
  target_date date,
  level text not null check (level in ('beginner', 'middle', 'advanced')),
  place text not null check (place in ('home', 'gym', 'swim')),
  equipment text[] not null default '{}' check (equipment <@ array['chair', 'bands', 'dumbbells']),
  days_per_week smallint not null check (days_per_week between 2 and 4),
  minutes smallint not null check (minutes in (10, 20, 30, 45)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Kept apart from profiles because health data needs the strictest access.
create table public.health_answers (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  heart_condition boolean not null,
  chest_pain boolean not null,
  dizziness boolean not null,
  joint_problem boolean not null,
  heart_medicine boolean not null,
  pregnancy boolean not null,
  other_reason boolean not null,
  sore_areas text[] not null default '{}'
    check (sore_areas <@ array['neck', 'shoulders', 'wrists', 'back', 'hips', 'knees', 'ankles']),
  needs_doctor boolean not null generated always as (
    heart_condition or chest_pain or dizziness or joint_problem or heart_medicine or pregnancy or other_reason
  ) stored,
  -- The form can only be sent with the consent box ticked, so each save renews the consent.
  consented_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.renew_health_consent()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.consented_at := now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger health_answers_updated_at before update on public.health_answers
  for each row execute function public.set_updated_at();
create trigger health_answers_consent before update on public.health_answers
  for each row execute function public.renew_health_consent();

alter table public.profiles enable row level security;
alter table public.health_answers enable row level security;

create policy "Members read their own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members create their own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members change their own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Members read their own health answers" on public.health_answers
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members create their own health answers" on public.health_answers
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members change their own health answers" on public.health_answers
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Members delete their own health answers" on public.health_answers
  for delete to authenticated using ((select auth.uid()) = user_id);

-- user_id and the timestamps are left out on purpose: the database fills them in.
revoke all on public.profiles, public.health_answers from anon, authenticated;
grant select,
  insert (first_name, sex, goal, target_date, level, place, equipment, days_per_week, minutes),
  update (first_name, sex, goal, target_date, level, place, equipment, days_per_week, minutes)
  on public.profiles to authenticated;
grant select, delete,
  insert (heart_condition, chest_pain, dizziness, joint_problem, heart_medicine, pregnancy, other_reason, sore_areas),
  update (heart_condition, chest_pain, dizziness, joint_problem, heart_medicine, pregnancy, other_reason, sore_areas)
  on public.health_answers to authenticated;

-- Deletes the signed-in member. Their profile and health answers go with the account.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
revoke execute on function public.set_updated_at(), public.renew_health_consent() from public, anon, authenticated;
