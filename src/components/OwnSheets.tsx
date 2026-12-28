import { useState, type FormEvent } from 'react';
import { isCardio } from '../data/ownExtras';
import { nameToSave, shortWeekdays, weekdays } from '../data/plans';
import { LONGEST_NAME, infoOf, isHeld, isTakenName, loggingOf, minutesOf, ownAmount, ownLimits, ownName, withMinutes, type OwnDay, type OwnExercise } from '../lib/ownProgram';
import { ruleText } from '../lib/ownRules';
import { exerciseName } from './ExerciseName';
import { Field, FormError } from './FormParts';
import { Sheet } from './Sheet';
import { t } from '../i18n';

export function Stepper({ name, value, limits: [min, max, step], show = String, onChange }: { name: string; value: number; /** How the number reads, when it is more than the number. */ show?: (value: number) => string; limits: readonly [number, number, number]; onChange: (value: number) => void }) {
  // A copied rest or hold can lie between two steps.
  const less = Math.max(min, Math.ceil(value / step) * step - step);
  const more = Math.min(max, Math.floor(value / step) * step + step);
  return (
    <div className="stepper" role="group" aria-label={name}>
      <span aria-hidden="true">{name}</span>
      <button type="button" aria-label={t('{name}, më pak', { name })} disabled={value <= min} onClick={() => onChange(less)}>−</button>
      <b role="status">{show(value)}</b>
      <button type="button" aria-label={t('{name}, më shumë', { name })} disabled={value >= max} onClick={() => onChange(more)}>+</button>
    </div>
  );
}

interface DoseProps {
  exercise: OwnExercise;
  suggested: OwnExercise;
  /** Its place in the workout, from 0. */
  at: number;
  count: number;
  onChange: (exercise: OwnExercise) => void;
  onMove: (by: 1 | -1) => void;
  onRemove: () => void;
  /** Opens how the exercise gets harder. Missing for cardio. */
  onRule?: () => void;
  /** Opens the choice of a superset. Missing when there is nothing to put together. */
  onSuperset?: () => void;
  onClose: () => void;
}

/** Sets, repetitions, rest and place of one exercise. */
export function DoseSheet({ exercise, suggested, at, count, onChange, onMove, onRemove, onRule, onSuperset, onClose }: DoseProps) {
  const { id, sets, amount, rest } = exercise;
  const [low, high = low] = amount;
  const cardio = isCardio(id);
  const change = (part: Partial<OwnExercise>) => onChange({ ...exercise, ...part });
  return (
    <Sheet title={exerciseName(id, infoOf(id).name)} onClose={onClose}>
      <p className="muted">{cardio ? t('E sugjeruar për ty: {minutes} minuta', { minutes: minutesOf(suggested) }) : t('E sugjeruar për ty: {sets} × {amount}, pushim {rest} s', { sets: suggested.sets, amount: ownAmount(suggested), rest: suggested.rest })}</p>
      <div className="steppers">
        {cardio && <Stepper name={t('Minuta')} value={minutesOf(exercise)} limits={ownLimits.minutes} onChange={(n) => onChange(withMinutes(exercise, n))} />}
        {!cardio && <Stepper name={t('Seri')} value={sets} limits={ownLimits.sets} onChange={(n) => change({ sets: n })} />}
        {!cardio && (isHeld(id) ? <Stepper name={t('Sekonda')} value={low} limits={ownLimits.seconds} onChange={(n) => change({ amount: [n] })} /> : (
          <>
            <Stepper name={t('Përsëritje, nga')} value={low} limits={ownLimits.reps} onChange={(n) => change({ amount: [n, Math.max(n, high)] })} />
            <Stepper name={t('deri në')} value={high} limits={ownLimits.reps} onChange={(n) => change({ amount: [Math.min(n, low), n] })} />
          </>
        ))}
        {!cardio && <Stepper name={t('Pushim, sekonda')} value={rest} limits={ownLimits.rest} onChange={(n) => change({ rest: n })} />}
      </div>
      <div className="own__moves">
        <button type="button" className="button button--quiet" disabled={at === 0} onClick={() => onMove(-1)}>{t('Më lart')}</button>
        <button type="button" className="button button--quiet" disabled={at === count - 1} onClick={() => onMove(1)}>{t('Më poshtë')}</button>
        <button type="button" className="button button--quiet" onClick={onRemove}>{t('Hiqe')}</button>
      </div>
      <div className="own__more">
        {onRule && <button type="button" className="button button--quiet" aria-haspopup="dialog" onClick={onRule}>{t('Si rritet')}<small>{ruleText(exercise.rule, loggingOf(id).kind === 'weight')}</small></button>}
        {onSuperset && <button type="button" className="button button--quiet" aria-haspopup="dialog" onClick={onSuperset}>{exercise.superset === undefined ? t('Bëje superseri') : t('Ndrysho superserinë')}</button>}
      </div>
      <button type="button" className="button button--accent button--big own__done" onClick={onClose}>{t('Në rregull')}</button>
    </Sheet>
  );
}

interface NameProps {
  workout: OwnDay;
  onSave: (name: string, day: number) => void;
  onRemove: () => void;
  onClose: () => void;
}

/** Gives a workout a name, moves it to another weekday, or takes it out of the week. */
export function NameSheet({ workout, onSave, onRemove, onClose }: NameProps) {
  const shown = ownName(workout);
  const [name, setName] = useState(shown);
  const [day, setDay] = useState(workout.day);
  const [taken, setTaken] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const typed = name.trim();
    if (isTakenName(typed)) return setTaken(true);
    // Left as it was, the name keeps following the exercises.
    onSave(typed === shown ? workout.name : nameToSave(typed), day);
  };
  return (
    <Sheet title={t('Emri dhe dita')} keepOpen onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label={t('Emri i stërvitjes')} value={name} maxLength={LONGEST_NAME} autoComplete="off" onChange={(e) => { setName(e.target.value); setTaken(false); }} />
        <div className="choice choice--days" role="group" aria-label={t('Dita')}>
          <div className="choice__label" aria-hidden="true">{t('Dita')}</div>
          <div className="choice__options">
            {weekdays.map((long, i) => <button key={long} type="button" aria-label={long} aria-pressed={day === i} onClick={() => setDay(i)}>{shortWeekdays[i]}</button>)}
          </div>
          <p className="choice__advice muted">{t('Nëse ajo ditë ka stërvitje, dy ditët i ndërrojnë vendet.')}</p>
        </div>
        <FormError message={taken ? t('Ky emër përdoret nga faqja. Zgjidh një tjetër.') : null} />
        <div className="form__buttons">
          <button type="button" className="button button--quiet" onClick={onRemove}>{t('Hiqe këtë stërvitje')}</button>
          <button className="button button--accent">{t('Në rregull')}</button>
        </div>
      </form>
    </Sheet>
  );
}
