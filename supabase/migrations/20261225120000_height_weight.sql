-- Height and weight, which members can leave empty. Gender is already kept in the sex column.
alter table public.profiles
  add column height_cm smallint check (height_cm between 100 and 250),
  add column weight_kg numeric(4, 1) check (weight_kg between 30 and 350);

grant insert (height_cm, weight_kg), update (height_cm, weight_kg) on public.profiles to authenticated;
