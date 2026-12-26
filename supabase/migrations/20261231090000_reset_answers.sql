-- Lets the signed-in member start the questions again. The next answers bring a new member number and a new start date, so the program is new too.
-- Workouts belong to the account and stay.
create function public.reset_my_answers()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from public.health_answers where user_id = auth.uid();
  delete from public.profiles where user_id = auth.uid();
end;
$$;

revoke execute on function public.reset_my_answers() from public, anon;
grant execute on function public.reset_my_answers() to authenticated;
