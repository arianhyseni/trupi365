-- The program a member makes: one row per member, always read and saved as a whole.
create table public.own_programs (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  -- [{ day, name, exercises: [{ id, sets, amount, rest }] }], see src/lib/ownProgram.ts
  days jsonb not null check (jsonb_typeof(days) = 'array' and jsonb_array_length(days) <= 7 and octet_length(days::text) <= 20000),
  -- Whether the member trains with it now. Otherwise they follow the program of the site.
  in_use boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger own_programs_updated_at before update on public.own_programs
  for each row execute function public.set_updated_at();

alter table public.own_programs enable row level security;

create policy "Members read their own program" on public.own_programs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members create their own program" on public.own_programs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members change their own program" on public.own_programs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Members delete their own program" on public.own_programs
  for delete to authenticated using ((select auth.uid()) = user_id);

-- user_id and the timestamps are left out on purpose: the database fills them in.
revoke all on public.own_programs from anon, authenticated;
grant select, delete, insert (days, in_use), update (days, in_use) on public.own_programs to authenticated;

-- Starting the questions again leads back to the program of the site. The member's own program is kept.
create or replace function public.reset_my_answers()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  update public.own_programs set in_use = false where user_id = auth.uid();
  delete from public.health_answers where user_id = auth.uid();
  delete from public.profiles where user_id = auth.uid();
end;
$$;
