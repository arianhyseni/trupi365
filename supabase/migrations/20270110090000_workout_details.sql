-- The diary of a workout: the member's own words, how tired they were after it, and how rested before it.
-- Only the member reads it. The pages of the admins don't get it.
-- Warm-ups, set types, effort, notes and supersets are part of "exercises", so they need no columns.
alter table public.workouts
  add column note text check (char_length(note) <= 1000),
  add column tiredness smallint check (tiredness between 1 and 5),
  add column recovery smallint check (recovery between 1 and 5);
grant insert (note, tiredness, recovery), update (note, tiredness, recovery) on public.workouts to authenticated;
