import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Muscle, Sex } from '../data/muscles';
import { shortWeekdays, weekdays } from '../data/plans';
import { formatNumber } from '../lib/text';
import { LOW_SETS, muscleLevels, setsPerMuscle, weeklyOverview } from '../lib/volume';
import type { WeekWorkout } from '../lib/week';
import { ExerciseName } from './ExerciseName';
import { StopSigns } from './StopSigns';
import { MuscleMap } from './MuscleMap';
import { t } from '../i18n';

// This holds the exercise pictures, so it loads only when someone taps a muscle.
const MuscleSheet = lazy(() => import('./MuscleSheet').then((sheet) => ({ default: sheet.MuscleSheet })));

/** Sets that give a muscle its full color, for one week and for one day. */
const FULL_WEEK = 12;
const FULL_DAY = 6;
/** Sets that fill a bar in the list. */
const FULL_BAR = 14;

interface Props {
  sex: Sex;
  /** The weekdays with a workout. 0 is Monday. */
  days: number[];
  /** One workout for each of these days. */
  workouts: WeekWorkout[];
  /** Advice under the exercises of a day, for a personal program. */
  advice?: string | ((workout: WeekWorkout) => string);
  /** Walking and other cardio for the days without a workout. */
  cardio?: string;
  /** Replaces the list of exercises of a day, for sports that are not only sets. Undefined keeps the list. */
  details?: (workout: WeekWorkout) => ReactNode | undefined;
  /** Replaces the sets for each muscle of the whole week. */
  summary?: ReactNode;
  /** The button that starts a workout. */
  start?: (workout: WeekWorkout) => ReactNode;
  /** The heading above the days. */
  children: ReactNode;
}

/** Today's workout, or the next one. 0 is Monday. */
function nextTrainingDay(days: number[]): number {
  const today = (new Date().getDay() + 6) % 7;
  return days.find((d) => d >= today) ?? days[0];
}

/** Says how a muscle works in swimming or aerobics, which have no sets. */
function workingWithoutSets(exercises: WeekWorkout['exercises'], muscle: Muscle): string | undefined {
  const exercise = exercises.find((e) => e.sets === 0 && [...e.main, ...e.helping].includes(muscle));
  return exercise && (exercise.plan.id === 'aerobics' ? t('punon gjatë aerobisë') : exercise.plan.kind === 'distance' ? t('punon gjatë notit') : t('punon gjatë intervaleve'));
}

/** A training week drawn on the body, with one button per day. */
export function WeekView({ sex, days, workouts, advice, cardio, details, summary, start, children }: Props) {
  /** The chosen weekday, or null for the whole week. */
  const [day, pick] = useState<number | null>(() => nextTrainingDay(days));
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  // New training days show the next workout again.
  const [shownDays, setShownDays] = useState(days);
  if (days.join() !== shownDays.join()) {
    setShownDays(days);
    pick(nextTrainingDay(days));
  }

  const workoutOn = (weekday: number): WeekWorkout | undefined => workouts[days.indexOf(weekday)];
  const selected = day === null ? undefined : workoutOn(day);
  const allExercises = workouts.flatMap((w) => w.exercises);
  const shown = day === null ? allExercises : selected?.exercises ?? [];
  const levels = muscleLevels(shown, day === null ? FULL_WEEK : FULL_DAY);

  const overview = weeklyOverview(allExercises);
  const forgotten = overview.filter((m) => m.sets < LOW_SETS).map((m) => m.name.toLowerCase());

  return (
    <section className="my-week gutter">
      <div className="container">
        {children}
        <div className="week" role="group" aria-label={t('Zgjidh ditën')}>
          <button type="button" className="week__all" aria-pressed={day === null} onClick={() => pick(null)}>{t('Gjithë java')}</button>
          {weekdays.map((name, i) => {
            const workout = workoutOn(i);
            return (
              <button key={name} type="button" className={workout ? 'is-training' : undefined} aria-pressed={day === i} aria-label={`${name}, ${workout?.name ?? t('Pushim')}`} onClick={() => pick(i)}>
                {shortWeekdays[i]}
              </button>
            );
          })}
        </div>
        <div className="halves">
          <MuscleMap sex={sex} levels={levels} picked={muscle} onPick={setMuscle} />

          <div className="card" aria-live="polite">
            {day === null ? summary ?? (
              <>
                <PanelTitle title={t('Seri për muskul')} note={t('gjithë java')} />
                <ul className="muscle-bars">
                  {overview.map((m) => (
                    <li key={m.id} className={m.sets < LOW_SETS ? 'is-low' : undefined}>
                      <span>{m.name}</span>
                      <span className="muscle-bars__track" aria-hidden="true">
                        <span style={{ width: `${Math.min(100, (m.sets / FULL_BAR) * 100)}%` }} />
                      </span>
                      <b>{formatNumber(m.sets)}</b>
                    </li>
                  ))}
                </ul>
                {/* Members can't change a personal program, so it doesn't point out what they train less. */}
                {!advice && <p>
                  {forgotten.length ? t('Pak punë këtë javë: {forgotten}.', { forgotten: forgotten.join(', ') }) : t('Asnjë muskul i harruar këtë javë.')}
                  {allExercises.some((e) => e.sets === 0) && <> {t('Noti ngjyros trupin, por nuk numërohet si seri.')}</>}
                </p>}
              </>
            ) : selected ? (
              <>
                <PanelTitle title={selected.name} note={weekdays[day]} />
                {selected.intro.map((line) => <p key={line} className="day-intro">{line}</p>)}
                {start?.(selected)}
                {details?.(selected) ?? <DayRows exercises={selected.exercises} />}
                {advice && <p className="advice">{typeof advice === 'string' ? advice : advice(selected)}</p>}
                {advice && <StopSigns />}
              </>
            ) : (
              <>
                <PanelTitle title={weekdays[day]} />
                {cardio && <p>{cardio}</p>}
                <p className="muted">{cardio ? t('Gjumi dhe ushqimi i mirë ndihmojnë. Muskuli rritet kur pushon.') : t('Ditë pushimi. Ecje e lehtë, gjumë dhe ushqim i mirë. Muskuli rritet kur pushon.')}</p>
              </>
            )}
          </div>
        </div>
        {muscle && (
          <Suspense>
            <MuscleSheet
              muscle={muscle}
              period={day === null ? t('Gjithë java') : weekdays[day]}
              sets={setsPerMuscle(shown)[muscle] ?? 0}
              withoutSets={workingWithoutSets(shown, muscle)}
              weekLinks={new Set(allExercises.map((e) => e.link))}
              onClose={() => setMuscle(null)}
            />
          </Suspense>
        )}
      </div>
    </section>
  );
}

/** The exercises of a workout, each one a link to its page. */
export const DayRows = ({ exercises }: Pick<WeekWorkout, 'exercises'>) => (
  <ul className="day-list exercise-rows">
    {exercises.map((e) => (
      <li key={e.name}>
        <Link to={e.link}><ExerciseName id={e.plan.id} name={e.name} /></Link>
        <span className="exercise-rows__dose"><b>{e.dose}</b>{e.detail && <small>{e.detail}</small>}</span>
      </li>
    ))}
  </ul>
);

function PanelTitle({ title, note }: { title: string; note?: string }) {
  return (
    <div className="panel-title">
      <h2>{title}</h2>
      {note && <span>{note}</span>}
    </div>
  );
}
