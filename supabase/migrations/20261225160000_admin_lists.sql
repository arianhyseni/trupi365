-- Every number on the admin overview opens the members or workouts behind it.

drop function public.admin_members(text, text, text, int, int);

/* Newest first. The state is all, new (joined in the last 7 days), finished or unfinished (with or without answers),
   active (trained in the last 7 days) or blocked. joined_week is the Monday of the week they joined. */
create function public.admin_members(
  search text default '', in_sport text default null, state text default 'all', first_row int default 0, max_rows int default 25,
  with_goal text default null, in_place text default null, joined_week date default null
)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  wanted text := lower(btrim(coalesce(search, '')));
  today date := public.local_today();
begin
  perform public.require_admin();
  return (
    with found as (
      select u.id, u.email, u.created_at, p.first_name, p.sport, a.role,
        coalesce(u.banned_until > now(), false) as blocked,
        w.last_workout, coalesce(w.workouts, 0) as workouts
      from auth.users u
      left join public.profiles p on p.user_id = u.id
      left join public.admins a on a.user_id = u.id
      left join (
        select user_id, max(performed_on) last_workout, count(*) workouts, bool_or(performed_on > today - 7 and performed_on <= today) active
        from public.workouts group by user_id
      ) w on w.user_id = u.id
      where (wanted = '' or strpos(lower(coalesce(u.email, '')), wanted) > 0 or strpos(lower(coalesce(p.first_name, '')), wanted) > 0)
        and (in_sport is null or p.sport = in_sport)
        and (with_goal is null or p.goal = with_goal)
        and (in_place is null or p.place = in_place)
        and (joined_week is null or date_trunc('week', u.created_at at time zone 'Europe/Tirane')::date = joined_week)
        and case state
          when 'new' then (u.created_at at time zone 'Europe/Tirane')::date > today - 7
          when 'finished' then p.user_id is not null
          when 'unfinished' then p.user_id is null
          when 'active' then w.active
          when 'blocked' then u.banned_until > now()
          else true
        end
    )
    select jsonb_build_object(
      'total', (select count(*) from found),
      'members', coalesce((
        select jsonb_agg(to_jsonb(page) order by page.created_at desc, page.id)
        from (select * from found order by created_at desc, id offset greatest(first_row, 0) limit least(greatest(max_rows, 1), 500)) page
      ), '[]')
    )
  );
end;
$$;

/* The workouts of all members, newest first, without the results. The days are optional and both count. */
create function public.admin_workouts(from_day date default null, to_day date default null, first_row int default 0, max_rows int default 25)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return (
    with found as (
      select w.id, w.user_id as member_id, p.first_name, u.email, w.name, w.performed_on, w.minutes, w.created_at
      from public.workouts w
      join auth.users u on u.id = w.user_id
      left join public.profiles p on p.user_id = w.user_id
      where (from_day is null or w.performed_on >= from_day) and (to_day is null or w.performed_on <= to_day)
    )
    select jsonb_build_object(
      'total', (select count(*) from found),
      'workouts', coalesce((
        select jsonb_agg(to_jsonb(page) - 'created_at' order by page.performed_on desc, page.created_at desc, page.id)
        from (select * from found order by performed_on desc, created_at desc, id offset greatest(first_row, 0) limit least(greatest(max_rows, 1), 500)) page
      ), '[]')
    )
  );
end;
$$;

revoke execute on function public.admin_members(text, text, text, int, int, text, text, date), public.admin_workouts(date, date, int, int) from public, anon, authenticated;
grant execute on function public.admin_members(text, text, text, int, int, text, text, date), public.admin_workouts(date, date, int, int) to authenticated;
