-- Answers for the approved training rules: age, recent training, and birth asked apart from pregnancy.
alter table public.profiles
  add column birth_year smallint check (birth_year between 1900 and 2100),
  add column trained_lately boolean,
  -- The first weeks of the program count from here.
  add column program_from date not null default current_date,
  -- Different for everyone. Members with the same answers get different exercises from it.
  add column member_number bigint generated always as identity unique;

grant insert (birth_year, trained_lately), update (birth_year, trained_lately) on public.profiles to authenticated;

create function public.restart_program()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.trained_lately is distinct from old.trained_lately then
    new.program_from := current_date;
  end if;
  return new;
end;
$$;
revoke execute on function public.restart_program() from public, anon, authenticated;

create trigger profiles_restart_program before update on public.profiles
  for each row execute function public.restart_program();

alter table public.health_answers
  add column recent_birth boolean,
  -- The version of the questions the member answered. Older answers don't cover diabetes, kidney disease and birth.
  add column questions_version smallint not null default 1,
  add column doctor_agreed_on date;

alter table public.health_answers drop column needs_doctor;
alter table public.health_answers add column needs_doctor boolean not null generated always as (
  heart_condition or chest_pain or dizziness or joint_problem or heart_medicine or pregnancy or coalesce(recent_birth, false) or other_reason
) stored;

grant insert (recent_birth, questions_version), update (recent_birth, questions_version) on public.health_answers to authenticated;

create or replace function public.renew_health_consent()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Only the form carries the consent box. Confirming the doctor's yes is a separate button.
  if new.doctor_agreed is not distinct from old.doctor_agreed then
    new.consented_at := now();
  end if;
  -- The doctor agreed to the old answers, not to the new ones.
  if (new.heart_condition, new.chest_pain, new.dizziness, new.joint_problem, new.heart_medicine, new.pregnancy, new.recent_birth, new.other_reason)
    is distinct from
    (old.heart_condition, old.chest_pain, old.dizziness, old.joint_problem, old.heart_medicine, old.pregnancy, old.recent_birth, old.other_reason)
  then
    new.doctor_agreed := false;
  end if;
  if new.doctor_agreed is distinct from old.doctor_agreed then
    new.doctor_agreed_on := case when new.doctor_agreed then current_date end;
  end if;
  return new;
end;
$$;
