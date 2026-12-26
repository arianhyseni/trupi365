import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Muscle, Sex } from '../data/muscles';
import { shortWeekdays, weekdays } from '../data/plans';
import { muscleLevels, setsPerMuscle } from '../lib/volume';
import type { WeekWorkout } from '../lib/week';
import { ExerciseName } from './ExerciseName';
import { StopSigns } from './StopSigns';
import { MuscleMap } from './MuscleMap';
import { MuscleSets, PanelTitle } from './MuscleSets';
import { t } from '../i18n';

// This holds the exercise pictures, so it loads only when someone taps a muscle.
const MuscleSheet = lazy(() => import('./MuscleSheet').then((sheet) => ({ default: sheet.MuscleSheet })));

/** Sets that give a muscle its full color, for one week and for one day. */
const FULL_WEEK = 12;
const FULL_DAY = 6;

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
  /** A program the member made, which they can change. */
  own?: boolean;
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
export function WeekView({ sex, days, workouts, advice, cardio, details, summary, own, start, children }: Props) {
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
                <MuscleSets exercises={allExercises} pointOut={own || !advice} />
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
