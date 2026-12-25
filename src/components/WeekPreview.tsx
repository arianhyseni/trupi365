import { useState, type CSSProperties } from 'react';
import { exercises } from '../data/exercises';
import { dayOptions, plans, shortWeekdays, trainingDays, workoutName, workouts, type DaysPerWeek } from '../data/plans';
import { Choice } from './Choice';
import { t } from '../i18n';

/** Sets that fill a whole bar. */
const FULL_BAR = 18;

/** The real week for training at home, as a taste of what members get. */
export function WeekPreview() {
  const [days, setDays] = useState<DaysPerWeek>(3);
  const plan = plans.home[days].map((id) => workouts[id]);
  const names = plan.map((w) => workoutName(w.name)).join(', ');
  const rest = 7 - days;

  return (
    <div className="week-preview">
      <h2>{t('Java jote, sipas kohës që ke')}</h2>
      <Choice label={t('Ditë në javë')} options={dayOptions} value={days} onChange={setDays} />
      <ul className="week-preview__bars" aria-hidden="true">
        {shortWeekdays.map((name, i) => {
          const workout = plan[trainingDays[days].indexOf(i)];
          const sets = workout?.exercises.reduce((sum, id) => sum + exercises[id].sets, 0) ?? 0;
          return (
            <li key={name} className={workout ? 'is-training' : undefined} style={{ '--fill': `${(sets / FULL_BAR) * 100}%` } as CSSProperties}>
              <span>{name}</span>
            </li>
          );
        })}
      </ul>
      <p className="muted" aria-live="polite">
        {t('Shembull në shtëpi: {names}. {rest} ditë pushim.', { names, rest })}
      </p>
    </div>
  );
}
