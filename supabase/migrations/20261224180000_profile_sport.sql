-- The sport a member chooses before signing up.
-- Members from before this choice have none until they next save their answers.
alter table public.profiles
  add column sport text check (sport in ('fitness', 'aerobics', 'hiit', 'crossfit', 'swimming', 'other'));

grant insert (sport), update (sport) on public.profiles to authenticated;
