-- What a member weighed, one note a day at most. The profile keeps the newest one, because the program and the food advice read it there.
create table public.weight_notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- The day on the member's own calendar, which can be a day ahead of the database.
  noted_on date not null default current_date check (noted_on >= '2000-01-01'),
  kg numeric(4, 1) not null check (kg between 30 and 350),
  primary key (user_id, noted_on)
);

alter table public.weight_notes enable row level security;

create policy "Members read their own weight notes" on public.weight_notes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members create their own weight notes" on public.weight_notes
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members change their own weight notes" on public.weight_notes
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Members delete their own weight notes" on public.weight_notes
  for delete to authenticated using ((select auth.uid()) = user_id);

-- user_id is left out on purpose: the database fills it in.
revoke all on public.weight_notes from anon, authenticated;
grant select, delete, insert (noted_on, kg), update (noted_on, kg) on public.weight_notes to authenticated;

-- What the member wants to weigh. Only used with the goal to lose weight.
alter table public.profiles add column target_weight_kg numeric(4, 1) check (target_weight_kg between 30 and 350);
grant insert (target_weight_kg), update (target_weight_kg) on public.profiles to authenticated;

-- Weights from before there were notes. The day of the last change is the closest known one.
insert into public.weight_notes (user_id, noted_on, kg)
select user_id, updated_at::date, weight_kg from public.profiles where weight_kg is not null;

create function public.weight_to_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  member uuid := coalesce(new.user_id, old.user_id);
begin
  -- A weight typed in the profile started this, so it is there already.
  if pg_trigger_depth() > 1 then return null; end if;
  update public.profiles set weight_kg = (
    select kg from public.weight_notes where user_id = member order by noted_on desc limit 1
  ) where user_id = member;
  return null;
end;
$$;

create function public.weight_to_notes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- A note started this, so it is written down already.
  if pg_trigger_depth() > 1 then return null; end if;
  insert into public.weight_notes (user_id, noted_on, kg) values (new.user_id, current_date, new.weight_kg)
  on conflict (user_id, noted_on) do update set kg = excluded.kg;
  return null;
end;
$$;

create trigger weight_notes_to_profile after insert or update or delete on public.weight_notes
  for each row execute function public.weight_to_profile();
create trigger profiles_new_weight after insert on public.profiles
  for each row when (new.weight_kg is not null) execute function public.weight_to_notes();
create trigger profiles_changed_weight after update of weight_kg on public.profiles
  for each row when (new.weight_kg is not null and new.weight_kg is distinct from old.weight_kg) execute function public.weight_to_notes();

revoke execute on function public.weight_to_profile(), public.weight_to_notes() from public, anon, authenticated;
