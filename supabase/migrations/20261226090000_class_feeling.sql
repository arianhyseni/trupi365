-- How an aerobics class felt. After two hard classes in a row, the next ones get easier.
alter table public.workouts add column feeling text check (feeling in ('easy', 'right', 'hard'));
grant insert (feeling), update (feeling) on public.workouts to authenticated;
