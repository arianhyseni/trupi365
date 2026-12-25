-- The weekdays a member trains on, from 0 (Monday) to 6 (Sunday). Without them, the site suggests days.
alter table public.profiles add column training_days smallint[];

-- In order and without repeats, one for each training day. The comparisons with a missing third or fourth day are null, which passes.
alter table public.profiles add constraint profiles_training_days_check check (
  training_days is null or (
    array_ndims(training_days) = 1 and array_lower(training_days, 1) = 1
    and cardinality(training_days) = days_per_week
    and array_position(training_days, null) is null
    and training_days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]
    and training_days[1] < training_days[2] and training_days[2] < training_days[3] and training_days[3] < training_days[4]
  )
);

grant insert (training_days), update (training_days) on public.profiles to authenticated;
