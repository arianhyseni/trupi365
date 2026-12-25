-- Claude reads the sources by itself, paid with the trainer's own API key. The function read-sources does the work.
-- Without the key, everything works as before: Claude reads when the trainer asks in the project.

create table public.knowledge_readings (
  id uuid primary key default gen_random_uuid(),
  -- The row stays when the source is deleted, because its cost still counts.
  source_id uuid references public.knowledge_sources (id) on delete set null,
  -- Empty until Claude has the request.
  batch_id text,
  -- In dollars. The highest it can be while Claude reads, and then what it was.
  cost numeric(8, 4) not null check (cost >= 0),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  -- Why nothing came out of it, or only a part.
  error text check (error in ('credit', 'key', 'too_big', 'unreadable', 'partial', 'failed'))
);
create unique index knowledge_readings_one_at_a_time on public.knowledge_readings (source_id) where finished_at is null;
create index knowledge_readings_source on public.knowledge_readings (source_id, started_at desc);

alter table public.knowledge_readings enable row level security;
revoke all on public.knowledge_readings from anon, authenticated;
grant select, update on public.knowledge_readings to service_role;
grant select on public.knowledge_sources, public.proposals to service_role;

/* The most that automatic reading may cost in a calendar month, in dollars. */
create function public.reading_limit() returns numeric language sql immutable set search_path = '' as $$ select 80.0 $$;

create function public.reading_spent() returns numeric language sql stable set search_path = ''
as $$
  select coalesce(sum(cost), 0) from public.knowledge_readings
  where started_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'
$$;

/* Keeps the highest cost aside before anything is sent, so two readings at once can't pass the limit together. */
create function public.admin_start_reading(source uuid, highest_cost numeric)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  reading uuid;
begin
  perform public.require_admin(super_only => true);
  perform pg_advisory_xact_lock(hashtext('knowledge_readings'));
  if highest_cost is null or highest_cost <= 0 or public.reading_spent() + highest_cost > public.reading_limit() then
    raise exception 'Monthly limit' using errcode = 'P0001';
  end if;
  insert into public.knowledge_readings (source_id, cost) values (source, highest_cost) returning id into reading;
  return reading;
end;
$$;

/* Only for the function read-sources. Saves everything at once, and only the first time. */
create function public.finish_reading(reading uuid, final_cost numeric, problem text, new_proposals jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  the_source uuid;
begin
  update public.knowledge_readings set cost = final_cost, error = problem, finished_at = now()
    where id = reading and finished_at is null
    returning source_id into the_source;
  if not found then return; end if;
  insert into public.proposals (kind, title, reason, audience, origin, source_id, change)
    select p ->> 'kind', p ->> 'title', p ->> 'reason', p ->> 'audience', p ->> 'origin', the_source, nullif(p -> 'change', 'null')
    from jsonb_array_elements(new_proposals) p;
  if problem is null or problem = 'partial' then
    update public.knowledge_sources set read_at = now() where id = the_source;
  end if;
end;
$$;

create or replace function public.admin_knowledge()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return jsonb_build_object(
    'sources', (
      select coalesce(jsonb_agg(to_jsonb(s) || jsonb_build_object(
        'proposals', (select count(*) from public.proposals p where p.source_id = s.id),
        'reading', (
          select jsonb_build_object('finished', r.finished_at is not null, 'error', r.error)
          from public.knowledge_readings r where r.source_id = s.id order by r.started_at desc limit 1
        )
      ) order by s.created_at desc, s.id), '[]')
      from public.knowledge_sources s
    ),
    'proposals', (select coalesce(jsonb_agg(to_jsonb(p) order by p.id desc), '[]') from public.proposals p),
    'spent', public.reading_spent(),
    'limit', public.reading_limit()
  );
end;
$$;

revoke execute on function
  public.reading_limit(), public.reading_spent(), public.admin_start_reading(uuid, numeric), public.finish_reading(uuid, numeric, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.admin_start_reading(uuid, numeric) to authenticated;
grant execute on function public.finish_reading(uuid, numeric, text, jsonb) to service_role;
