-- The overview shows who trains, who has stopped and who has not started. Only this one function changes.

/* Newest first, or the latest workout first for active and stopped. The state is all, new (joined in the last 7 days),
   finished or unfinished (with or without answers), active (trained in the last 7 days), stopped (trained, but not in
   the last 7 days), idle (never trained) or blocked. joined_week is the Monday of the week they joined. */
create or replace function public.admin_members(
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
        w.last_workout, coalesce(w.workouts, 0) as workouts,
        case when state in ('active', 'stopped') then w.last_workout end as first_by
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
          when 'stopped' then not w.active
          when 'idle' then w.user_id is null
          when 'blocked' then u.banned_until > now()
          else true
        end
    )
    select jsonb_build_object(
      'total', (select count(*) from found),
      'members', coalesce((
        select jsonb_agg(to_jsonb(page) - 'first_by' order by page.first_by desc nulls last, page.created_at desc, page.id)
        from (select * from found order by first_by desc nulls last, created_at desc, id offset greatest(first_row, 0) limit least(greatest(max_rows, 1), 500)) page
      ), '[]')
    )
  );
end;
$$;
