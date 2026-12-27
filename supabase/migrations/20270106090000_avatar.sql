-- The picture a member chooses for the profile, such as f-25-3: woman, 25 to 34, the third one. Empty while the first letter of the name stands there.
alter table public.profiles
  add column avatar text check (avatar ~ '^[fm]-(18|25|35|45)-[1-5]$');

grant insert (avatar), update (avatar) on public.profiles to authenticated;
