-- Each proposal carries Claude's advice on it, and an accepted idea is marked once it is on the site.
alter table public.proposals
  add column advice text check (advice in ('yes', 'no')),
  add column advice_why text check (char_length(btrim(advice_why)) between 1 and 300),
  -- Only for options. Set by hand when the idea goes live.
  add column built_at timestamptz,
  add check ((advice is null) = (advice_why is null)),
  add check (built_at is null or kind = 'option');

create or replace function public.finish_reading(reading uuid, final_cost numeric, problem text, new_proposals jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  the_source uuid;
begin
  update public.knowledge_readings set cost = final_cost, error = problem, finished_at = now()
    where id = reading and finished_at is null
    returning source_id into the_source;
  if not found then return; end if;
  insert into public.proposals (kind, title, reason, audience, origin, source_id, change, advice, advice_why)
    select p ->> 'kind', p ->> 'title', p ->> 'reason', p ->> 'audience', p ->> 'origin', the_source, nullif(p -> 'change', 'null'), p ->> 'advice', p ->> 'advice_why'
    from jsonb_array_elements(new_proposals) p;
  if problem is null or problem = 'partial' then
    update public.knowledge_sources set read_at = now() where id = the_source;
  end if;
end;
$$;
