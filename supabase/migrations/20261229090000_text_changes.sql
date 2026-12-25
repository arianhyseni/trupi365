-- Albanian texts and exercise names that an admin worded differently. Every other text stays as it is in the code.
create table public.text_edits (
  -- The text in the code.
  original text primary key check (char_length(original) between 1 and 2000),
  albanian text not null check (char_length(btrim(albanian)) between 1 and 2000),
  updated_at timestamptz not null default now()
);
alter table public.text_edits enable row level security;
revoke all on public.text_edits from anon, authenticated;

alter table public.admin_log
  drop constraint admin_log_action_check,
  add constraint admin_log_action_check
    check (action in ('block', 'unblock', 'delete', 'make_admin', 'remove_admin', 'exercise', 'announcement', 'approve', 'unapprove',
      'add_source', 'delete_source', 'approve_proposal', 'decline_proposal', 'comment_proposal', 'reopen_proposal', 'texts'));

/* All changed texts at once, for every visitor: {"text in the code": "text to show"}. */
create function public.text_changes()
returns jsonb language sql stable security definer set search_path = ''
as $$ select coalesce(jsonb_object_agg(original, albanian), '{}') from public.text_edits $$;

/* Saves [{"original": ..., "albanian": ...}]. A text that is empty, or the same as in the code, is no longer changed. Answers how many really changed. */
create function public.admin_save_texts(changes jsonb)
returns int language plpgsql security definer set search_path = ''
as $$
declare
  removed int;
  saved int;
begin
  perform public.require_admin();
  if jsonb_array_length(changes) > 2000 then raise exception 'Too many texts'; end if;
  delete from public.text_edits e using jsonb_to_recordset(changes) as c (original text, albanian text)
    where e.original = c.original and btrim(coalesce(c.albanian, '')) in ('', c.original);
  get diagnostics removed = row_count;
  insert into public.text_edits as e (original, albanian)
    select c.original, btrim(c.albanian) from jsonb_to_recordset(changes) as c (original text, albanian text)
    where btrim(coalesce(c.albanian, '')) not in ('', c.original)
    on conflict (original) do update set albanian = excluded.albanian, updated_at = now() where e.albanian <> excluded.albanian;
  get diagnostics saved = row_count;
  if removed + saved > 0 then
    insert into public.admin_log (admin_id, action, amount) values (auth.uid(), 'texts', removed + saved);
  end if;
  return removed + saved;
end;
$$;

revoke execute on function public.text_changes(), public.admin_save_texts(jsonb) from public, anon, authenticated;
grant execute on function public.text_changes() to anon, authenticated;
grant execute on function public.admin_save_texts(jsonb) to authenticated;
