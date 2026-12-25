-- Admins approve many exercises at once, or take the approval back. The log keeps one row for each time, with the number.
alter table public.admin_log
  add column amount int,
  drop constraint admin_log_action_check,
  add constraint admin_log_action_check
    check (action in ('block', 'unblock', 'delete', 'make_admin', 'remove_admin', 'exercise', 'announcement', 'approve', 'unapprove'));

/* Changes only the approved mark, never the texts or the hiding. Answers how many exercises really changed. */
create function public.admin_approve_exercises(ids text[], is_approved boolean)
returns int language plpgsql security definer set search_path = ''
as $$
declare
  changed int;
begin
  perform public.require_admin();
  if cardinality(ids) > 1000 then raise exception 'Too many exercises'; end if;
  if is_approved then
    insert into public.exercise_edits as e (exercise_id, approved)
      select distinct unnest(ids), true
      on conflict (exercise_id) do update set approved = true, updated_at = now() where not e.approved;
  else
    update public.exercise_edits e set approved = false, updated_at = now() where e.approved and e.exercise_id = any (ids);
  end if;
  get diagnostics changed = row_count;
  if changed > 0 then
    insert into public.admin_log (admin_id, action, amount) values (auth.uid(), case when is_approved then 'approve' else 'unapprove' end, changed);
  end if;
  return changed;
end;
$$;

/* The same list as before, with the number of exercises. */
create or replace function public.admin_list_log()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return (
    select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'action', l.action, 'created_at', l.created_at, 'exercise_id', l.exercise_id, 'amount', l.amount,
      'admin', a.email, 'member_id', m.id, 'member', m.email) order by l.id desc), '[]')
    from (select * from public.admin_log order by id desc limit 200) l
    left join auth.users a on a.id = l.admin_id left join auth.users m on m.id = l.member_id
  );
end;
$$;

revoke execute on function public.admin_approve_exercises(text[], boolean) from public, anon, authenticated;
grant execute on function public.admin_approve_exercises(text[], boolean) to authenticated;
