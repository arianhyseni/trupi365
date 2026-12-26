-- Up to 6 training days, for Fitnes.
alter table public.profiles drop constraint profiles_days_per_week_check;
alter table public.profiles add constraint profiles_days_per_week_check check (days_per_week between 2 and 6);

-- In order and without repeats, one for each training day. The comparisons with a missing day are null, which passes.
alter table public.profiles drop constraint profiles_training_days_check;
alter table public.profiles add constraint profiles_training_days_check check (
  training_days is null or (
    array_ndims(training_days) = 1 and array_lower(training_days, 1) = 1
    and cardinality(training_days) = days_per_week
    and array_position(training_days, null) is null
    and training_days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]
    and training_days[1] < training_days[2] and training_days[2] < training_days[3] and training_days[3] < training_days[4]
    and training_days[4] < training_days[5] and training_days[5] < training_days[6]
  )
);

-- How the workouts are split over the week: a name from src/data/splits.ts. Without it, the site suggests one.
alter table public.profiles add column split text check (split ~ '^[A-Za-z]{1,30}$');
grant insert (split), update (split) on public.profiles to authenticated;
