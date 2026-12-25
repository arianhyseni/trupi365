-- The site is also in English. Admins write the message for members and the steps of an exercise in both languages.
alter table public.announcement add column english text check (char_length(btrim(english)) between 1 and 500);
alter table public.exercise_edits add column english_steps text check (char_length(btrim(english_steps)) between 1 and 4000);

/* The message for members who use the site in English. Null when it was written only in Albanian. */
create function public.current_announcement_english()
returns text language sql stable security definer set search_path = ''
as $$ select english from public.announcement where active and (ends_on is null or ends_on >= public.local_today()) $$;

create or replace function public.admin_announcement()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return (select jsonb_build_object('text', text, 'english', coalesce(english, ''), 'active', active, 'ends_on', ends_on) from public.announcement);
end;
$$;

drop function public.admin_save_announcement(text, boolean, date);
create function public.admin_save_announcement(new_text text, new_english text, is_active boolean, last_day date)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  insert into public.announcement (text, english, active, ends_on) values (btrim(new_text), nullif(btrim(new_english), ''), is_active, last_day)
    on conflict (id) do update set text = excluded.text, english = excluded.english, active = excluded.active, ends_on = excluded.ends_on, updated_at = now();
  insert into public.admin_log (admin_id, action) values (auth.uid(), 'announcement');
end;
$$;

drop function public.admin_save_exercise(text, text, text, text, boolean, boolean);
create function public.admin_save_exercise(id text, new_name text, new_english text, new_steps text, new_english_steps text, is_hidden boolean, is_approved boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  insert into public.exercise_edits (exercise_id, name, english, steps, english_steps, hidden, approved)
    values (id, nullif(btrim(new_name), ''), nullif(btrim(new_english), ''), nullif(btrim(new_steps), ''), nullif(btrim(new_english_steps), ''), is_hidden, is_approved)
    on conflict (exercise_id) do update set name = excluded.name, english = excluded.english, steps = excluded.steps, english_steps = excluded.english_steps,
      hidden = excluded.hidden, approved = excluded.approved, updated_at = now();
  insert into public.admin_log (admin_id, action, exercise_id) values (auth.uid(), 'exercise', id);
end;
$$;

revoke execute on function
  public.current_announcement_english(), public.admin_save_announcement(text, text, boolean, date),
  public.admin_save_exercise(text, text, text, text, text, boolean, boolean)
  from public, anon, authenticated;
grant execute on function
  public.current_announcement_english(), public.admin_save_announcement(text, text, boolean, date),
  public.admin_save_exercise(text, text, text, text, text, boolean, boolean)
  to authenticated;
