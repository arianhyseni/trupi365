-- What a member changed in the program of the site: exercises replaced, taken out or added. See ProgramEdit in src/account/options.ts.
-- The program is still built from the answers, and these changes come on top.
alter table public.profiles
  add column program_edits jsonb not null default '[]'
    check (jsonb_typeof(program_edits) = 'array' and jsonb_array_length(program_edits) <= 100 and octet_length(program_edits::text) <= 20000),
  -- Whether the member chose jumps, for the sports that offer them. The site still leaves them out for members who should not jump.
  add column jumps boolean not null default false;

grant insert (program_edits, jumps), update (program_edits, jumps) on public.profiles to authenticated;
