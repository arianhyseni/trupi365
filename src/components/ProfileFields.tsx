import { Link } from 'react-router';
import {
  HEALTH_VERSION, equipmentOptions, goals, healthQuestions, levels, minuteOptions, soreAreas, sports,
  type HealthAnswers, type HealthQuestion, type Profile, type ProfileAnswers, type SavedHealth, type SoreArea,
} from '../account/options';
import { dayOptions, placeOptions } from '../data/plans';
import { todayIso } from '../lib/date';
import { Choice } from './Choice';
import { DateField } from './DateField';
import { Checkbox, MultiChoice } from './FormParts';

export type GoalAnswers = Pick<ProfileAnswers, 'sport' | 'goal' | 'target_date' | 'level' | 'trained_lately'>;
export type WeekAnswers = Pick<ProfileAnswers, 'place' | 'equipment' | 'days_per_week' | 'minutes'>;

interface Props<T> {
  value: T;
  onChange: (changes: Partial<T>) => void;
}

function YesNo({ name, legend, value, onChange }: { name: string; legend: string; value: boolean | null | undefined; onChange: (value: boolean) => void }) {
  return (
    <fieldset className="yes-no">
      <legend>{legend}</legend>
      {[true, false].map((answer) => (
        <label key={String(answer)}>
          <input type="radio" name={name} checked={value === answer} onChange={() => onChange(answer)} />
          <span>{answer ? 'Po' : 'Jo'}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** Sport, goal and experience. */
export function GoalFields({ value, onChange }: Props<GoalAnswers>) {
  return (
    <>
      <Choice label="Cili është sporti yt?" options={sports} value={value.sport} onChange={(sport) => onChange({ sport })} />
      <Choice label="Çfarë dëshiron më shumë?" options={goals} value={value.goal} onChange={(goal) => onChange({ goal })} />
      <DateField label="Deri kur? (nëse ke një datë)" min={todayIso()} value={value.target_date} onChange={(target_date) => onChange({ target_date })} />
      <Choice label="Sa përvojë ke?" options={levels} value={value.level} onChange={(level) => onChange({ level })} />
      <YesNo name="trained_lately" legend="A je stërvitur rregullisht në 3 muajt e fundit? (të paktën 30 minuta, 3 ditë në javë)" value={value.trained_lately} onChange={(trained_lately) => onChange({ trained_lately })} />
    </>
  );
}

export function goalProblem({ sport, trained_lately }: GoalAnswers): string | null {
  if (!sport) return 'Zgjidh një sport.';
  if (trained_lately === null) return 'Përgjigju nëse je stërvitur rregullisht në 3 muajt e fundit.';
  return null;
}

/** Place, equipment, days and minutes. */
export function WeekFields({ value, onChange }: Props<WeekAnswers>) {
  return (
    <>
      <Choice label="Ku stërvitesh?" options={placeOptions} value={value.place} onChange={(place) => onChange({ place })} />
      {value.place === 'home' && (
        <MultiChoice label="Çfarë ke në shtëpi?" hint="Nëse nuk ke asgjë, lëre bosh." options={equipmentOptions} values={value.equipment} onChange={(equipment) => onChange({ equipment })} />
      )}
      <Choice label="Sa ditë në javë?" options={dayOptions} value={value.days_per_week} onChange={(days_per_week) => onChange({ days_per_week })} />
      <Choice label="Sa minuta ke në ditë?" options={minuteOptions} value={value.minutes} onChange={(minutes) => onChange({ minutes })} />
    </>
  );
}

/** Equipment only counts at home. */
export const homeEquipment = ({ place, equipment }: WeekAnswers) => (place === 'home' ? equipment : []);

/** The health answers while the form is open. Unanswered questions are missing. */
export interface HealthDraft {
  answers: Partial<Record<HealthQuestion, boolean>>;
  sore: SoreArea[];
}

/** Questions that changed since the last time, or were not asked for the saved gender, stay open, so the member answers them. */
export function healthDraft(health: SavedHealth | null, savedSex: Profile['sex'] | undefined): HealthDraft {
  if (!health) return { answers: {}, sore: [] };
  const { recent_birth, heart_condition, pregnancy, chest_pain, dizziness, joint_problem, heart_medicine, other_reason } = health;
  const answers: HealthDraft['answers'] = { chest_pain, dizziness, joint_problem, heart_medicine, other_reason };
  if (health.questions_version >= HEALTH_VERSION) {
    answers.heart_condition = heart_condition;
    if (savedSex === 'f') Object.assign(answers, { pregnancy, recent_birth: recent_birth ?? undefined });
  }
  return { answers, sore: health.sore_areas };
}

const questionsFor = (sex: Profile['sex'] | null) => healthQuestions.filter((q) => !('onlyWomen' in q) || sex === 'f');

export function healthProblem({ answers }: HealthDraft, sex: Profile['sex'] | null): string | null {
  return questionsFor(sex).some((q) => answers[q.key] === undefined) ? 'Përgjigju të gjitha pyetjeve me Po ose Jo.' : null;
}

/** What is saved. Questions that are not asked count as no. */
export function healthAnswers({ answers, sore }: HealthDraft, sex: Profile['sex'] | null): HealthAnswers {
  const asked = questionsFor(sex);
  const complete = Object.fromEntries(healthQuestions.map((q) => [q.key, asked.includes(q) && answers[q.key] === true])) as Record<HealthQuestion, boolean>;
  return { ...complete, questions_version: HEALTH_VERSION, sore_areas: sore };
}

/** The health questions with the consent box. */
export function HealthFields({ sex, value, onChange }: Props<HealthDraft> & { sex: Profile['sex'] | null }) {
  return (
    <>
      <p>Anëtarët e tjerë nuk i shohin dot këto përgjigje. Na duhen për të të thënë nëse duhet të flasësh me mjekun para se të fillosh, dhe për t'i hequr nga programi ushtrimet që ngarkojnë pjesët ku ke dhimbje.</p>
      {questionsFor(sex).map((q) => (
        <YesNo key={q.key} name={q.key} legend={q.text} value={value.answers[q.key]} onChange={(answer) => onChange({ answers: { ...value.answers, [q.key]: answer } })} />
      ))}
      <MultiChoice label="Ku ke dhimbje ose lëndim?" hint="Nëse askund, lëre bosh." options={soreAreas} values={value.sore} onChange={(sore) => onChange({ sore })} />
      <Checkbox required>Pajtohem që Trupi365 t'i ruajë këto të dhëna për shëndetin tim dhe t'i përdorë për programin tim. Mund t'i fshij kur të dua. <Link to="/privatesia" target="_blank">Lexo më shumë</Link></Checkbox>
    </>
  );
}
