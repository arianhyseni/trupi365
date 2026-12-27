import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router';
import {
  HEALTH_VERSION, equipmentOptions, goals, healthQuestions, labelOf, levels, minuteOptions, soreAreas, sports,
  type HealthAnswers, type HealthQuestion, type Profile, type ProfileAnswers, type SavedHealth, type SoreArea, type Sport,
} from '../account/options';
import { dayOptions, placeOptions, shortWeekdays, trainingDays, weekdays } from '../data/plans';
import { todayIso } from '../lib/date';
import { daysAdvice, daysProblem, isDaysPerWeek, mostDays } from '../lib/trainingDays';
import { Choice } from './Choice';
import { DateField } from './DateField';
import { Checkbox, MultiChoice } from './FormParts';
import { t } from '../i18n';
import { Rich } from './Rich';

export type GoalAnswers = Pick<ProfileAnswers, 'sport' | 'goal' | 'target_date' | 'level' | 'trained_lately'>;
export type WeekAnswers = Pick<ProfileAnswers, 'place' | 'equipment' | 'days_per_week' | 'training_days' | 'minutes'>;
export type DayAnswers = Pick<WeekAnswers, 'days_per_week' | 'training_days'>;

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
          <span>{answer ? t('Po') : t('Jo')}</span>
        </label>
      ))}
    </fieldset>
  );
}

type SportProps = Props<Pick<ProfileAnswers, 'sport'>>;

export function SportField({ value, onChange }: SportProps) {
  return <Choice label={t('Cili është sporti yt?')} options={sports} value={value.sport} onChange={(sport) => onChange({ sport })} />;
}

/** One line for a sport that is already chosen. The question opens only to change it, or when there is no sport yet. */
export function SportLine({ value, onChange }: SportProps) {
  const [asking, setAsking] = useState(!value.sport);
  const ref = useRef<HTMLDivElement>(null);
  // The button that was pressed goes away, so keyboard and screen reader users continue on what takes its place.
  const show = (question: boolean) => {
    flushSync(() => setAsking(question));
    ref.current?.querySelector<HTMLElement>("[aria-pressed='true'], .sport-line button")?.focus();
  };
  return (
    <div ref={ref}>
      {asking || !value.sport
        ? <SportField value={value} onChange={(changes) => { onChange(changes); show(false); }} />
        : (
          <div className="sport-line">
            <p><Rich text="Sporti yt: <b>{sport}</b>" values={{ sport: labelOf(sports, value.sport) }} /></p>
            <button type="button" className="button button--quiet" aria-label={t('Ndrysho sportin')} onClick={() => show(true)}>{t('Ndrysho')}</button>
          </div>
        )}
    </div>
  );
}

/** Goal and experience. */
export function GoalFields({ value, onChange }: Props<Omit<GoalAnswers, 'sport'>>) {
  return (
    <>
      <Choice label={t('Çfarë dëshiron më shumë?')} options={goals} value={value.goal} onChange={(goal) => onChange({ goal })} />
      <DateField label={t('Deri kur? (nëse ke një datë)')} min={todayIso()} value={value.target_date} onChange={(target_date) => onChange({ target_date })} />
      <Choice label={t('Sa përvojë ke?')} options={levels} value={value.level} onChange={(level) => onChange({ level })} />
      <TrainedLately value={value} onChange={onChange} />
    </>
  );
}

export const TrainedLately = ({ value, onChange }: Props<Pick<GoalAnswers, 'trained_lately'>>) => (
  <YesNo name="trained_lately" legend={t('A je stërvitur rregullisht në 3 muajt e fundit? (të paktën 30 minuta, 3 ditë në javë)')} value={value.trained_lately} onChange={(trained_lately) => onChange({ trained_lately })} />
);

export function goalProblem({ sport, trained_lately }: GoalAnswers): string | null {
  if (!sport) return t('Zgjidh një sport.');
  if (trained_lately === null) return t('Përgjigju nëse je stërvitur rregullisht në 3 muajt e fundit.');
  return null;
}

export const chosenDays = ({ days_per_week, training_days }: DayAnswers) => training_days ?? trainingDays[days_per_week];

/** The answers after pressing a day, or null when the sport has no room for one more. */
export function toggleDay(value: DayAnswers, day: number, sport: Sport | null): Partial<DayAnswers> | null {
  const days = chosenDays(value);
  if (!days.includes(day) && days.length >= mostDays(sport)) return null;
  const training_days = days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort();
  return { training_days, ...(isDaysPerWeek(training_days.length) && { days_per_week: training_days.length }) };
}

/** How many days, and which ones. The number suggests days, and the days set the number. */
export function DayFields({ sport, split, value, onChange }: Props<DayAnswers> & { sport: Sport | null; split?: Profile['split'] }) {
  const days = chosenDays(value);
  const most = mostDays(sport);
  const full = days.length >= most;
  const advice = daysAdvice(sport, days, split);
  const toggle = (day: number) => {
    const next = toggleDay(value, day, sport);
    if (next) onChange(next);
  };
  return (
    <>
      <Choice label={t('Sa ditë në javë?')} options={dayOptions.filter((o) => o.value <= most)} value={isDaysPerWeek(days.length) ? days.length : null} onChange={(days_per_week) => onChange({ days_per_week, training_days: null })} />
      <div className="choice choice--days" role="group" aria-label={`${t('Cilat ditë?')} ${t('Prek një ditë për ta hequr, pastaj tjetrën.')}`}>
        <div className="choice__label" aria-hidden="true">{t('Cilat ditë?')}<small>{t('Prek një ditë për ta hequr, pastaj tjetrën.')}</small></div>
        <div className="choice__options">
          {weekdays.map((name, day) => {
            const chosen = days.includes(day);
            return <button key={name} type="button" aria-label={name} aria-pressed={chosen} disabled={full && !chosen} onClick={() => toggle(day)}>{shortWeekdays[day]}</button>;
          })}
        </div>
        <p className="choice__advice" role="status">{advice}</p>
      </div>
    </>
  );
}

export const weekProblem = (sport: Sport | null, value: DayAnswers) => daysProblem(sport, chosenDays(value));

/** Place, equipment, days and minutes. */
export function WeekFields({ sport, split, value, onChange }: Props<WeekAnswers> & { sport: Sport | null; split?: Profile['split'] }) {
  return (
    <>
      <Choice label={t('Ku stërvitesh?')} options={placeOptions} value={value.place} onChange={(place) => onChange({ place })} />
      {value.place === 'home' && (
        <MultiChoice label={t('Çfarë ke në shtëpi?')} hint={t('Nëse nuk ke asgjë, lëre bosh.')} options={equipmentOptions} values={value.equipment} onChange={(equipment) => onChange({ equipment })} />
      )}
      <DayFields sport={sport} split={split} value={value} onChange={onChange} />
      <Choice label={t('Sa minuta ke në ditë?')} options={minuteOptions} value={value.minutes} onChange={(minutes) => onChange({ minutes })} />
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

export const questionsFor = (sex: Profile['sex'] | null) => healthQuestions.filter((q) => !('onlyWomen' in q) || sex === 'f');

export function healthProblem({ answers }: HealthDraft, sex: Profile['sex'] | null): string | null {
  return questionsFor(sex).some((q) => answers[q.key] === undefined) ? t('Përgjigju të gjitha pyetjeve me Po ose Jo.') : null;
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
      <p>{t('Anëtarët e tjerë nuk i shohin dot këto përgjigje. Na duhen për të të thënë nëse duhet të flasësh me mjekun para se të fillosh, dhe për t\'i hequr nga programi ushtrimet që ngarkojnë pjesët ku ke dhimbje.')}</p>
      {questionsFor(sex).map((q) => (
        <YesNo key={q.key} name={q.key} legend={q.text} value={value.answers[q.key]} onChange={(answer) => onChange({ answers: { ...value.answers, [q.key]: answer } })} />
      ))}
      <MultiChoice label={t('Ku ke dhimbje ose lëndim?')} hint={t('Nëse askund, lëre bosh.')} options={soreAreas} values={value.sore} onChange={(sore) => onChange({ sore })} />
      <Checkbox required><Rich text="Pajtohem që Trupi365 t'i ruajë këto të dhëna për shëndetin tim dhe t'i përdorë për programin tim dhe për këshillat e ushqimit dhe të gjumit. Mund t'i fshij kur të dua. <a>Lexo më shumë</a>" tags={{ a: <Link to="/privatesia" target="_blank" /> }} /></Checkbox>
    </>
  );
}
