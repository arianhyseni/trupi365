-- A member who should see a doctor first can say that the doctor agreed, and then gets a program.
alter table public.health_answers add column doctor_agreed boolean not null default false;

grant update (doctor_agreed) on public.health_answers to authenticated;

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
  if (new.heart_condition, new.chest_pain, new.dizziness, new.joint_problem, new.heart_medicine, new.pregnancy, new.other_reason)
    is distinct from
    (old.heart_condition, old.chest_pain, old.dizziness, old.joint_problem, old.heart_medicine, old.pregnancy, old.other_reason)
  then
    new.doctor_agreed := false;
  end if;
  return new;
end;
$$;
