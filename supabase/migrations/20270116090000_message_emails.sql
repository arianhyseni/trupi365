-- An email says that a message or an answer waits on the site. It never holds the message itself.
alter table public.messages add column emailed_at timestamptz;

/* Who gets an email about this message, or null when nobody does. Only the Edge Function message-email calls it, with the sender it checked.
   One email for each side until they open the conversation, so ten messages in a row are one email. */
create function public.message_email(message uuid, sender uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  m public.messages;
begin
  select * into m from public.messages where id = message;
  if m.id is null or sender is distinct from (case when m.from_team then m.admin_id else m.user_id end) then return null; end if;
  -- One at a time for each conversation, so two messages at once are one email.
  perform pg_advisory_xact_lock(hashtextextended('email' || m.user_id::text, 0));
  if exists (select 1 from public.messages o where o.user_id = m.user_id and o.from_team = m.from_team and o.read_at is null and o.emailed_at is not null) then return null; end if;
  update public.messages set emailed_at = now() where id = message and read_at is null and created_at > now() - interval '1 hour';
  if not found then return null; end if;
  return (
    select jsonb_build_object('from_team', m.from_team, 'to', coalesce(jsonb_agg(jsonb_build_object('email', u.email,
      'lang', case when to_jsonb(u) -> 'raw_user_meta_data' ->> 'lang' = 'en' then 'en' else 'sq' end)), '[]'))
    from auth.users u
    where u.email_confirmed_at is not null and u.email is not null and (u.banned_until is null or u.banned_until <= now())
      and case when m.from_team then u.id = m.user_id else u.id <> sender and exists (select 1 from public.admins a where a.user_id = u.id) end
  );
end;
$$;

/* The email did not go out, so the next message tries again. */
create function public.message_email_failed(message uuid)
returns void language sql security definer set search_path = ''
as $$ update public.messages set emailed_at = null where id = message $$;

revoke execute on function public.message_email(uuid, uuid), public.message_email_failed(uuid) from public, anon, authenticated;
grant execute on function public.message_email(uuid, uuid), public.message_email_failed(uuid) to service_role;
