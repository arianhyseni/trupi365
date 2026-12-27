import { Suspense, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { trackedMuscles, type Muscle, type Sex } from '../data/muscles';
import { isCardio } from '../data/ownExtras';
import { weekdays } from '../data/plans';
import { addDays, todayIso, weekdayOf } from '../lib/date';
import { askTours } from '../lib/help';
import { lazyPart } from '../lib/lazyPart';
import type { SavedWorkout } from '../lib/training';
import { muscleLevels, setsPerMuscle } from '../lib/volume';
import type { WeekWorkout } from '../lib/week';
import { litMuscles, nextWorkout, planWeek, savedThisWeek, workedSets, type NextWorkout } from '../lib/weekDone';
import { Choice } from './Choice';
import { DayColumns } from './DayColumns';
import { ExerciseName } from './ExerciseName';
import { More } from './More';
import { StopSigns } from './StopSigns';
import { Tour, useTour } from './Tour';
import { MuscleMap } from './MuscleMap';
import { MuscleSets } from './MuscleSets';
import { Rich } from './Rich';
import { t } from '../i18n';

// This holds the exercise pictures, so it loads only when someone taps a muscle.
const MuscleSheet = lazyPart(() => import('./MuscleSheet').then((sheet) => sheet.MuscleSheet));

/** Sets that give a muscle its full color, for one week and for one day. */
const FULL_WEEK = 12;
const FULL_DAY = 6;

const bodyViews = [{ value: 'plan', label: t('Plani') }, { value: 'done', label: t('E bëra') }] as const;
const ALL_MUSCLES = Object.keys(trackedMuscles).length;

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
  title: string;
  /** The member's workouts so far, for the check marks of this week. */
  trained?: SavedWorkout[];
  /** What to know about this week, closed behind one line with the other advice. */
  notes?: ReactNode;
  /** The way to a program of their own, right under the start button. */
  make?: ReactNode;
  /** Ways to other pages, below that. */
  pads: ReactNode;
  /** Something the member can do besides the week, under the pads. */
  offer?: ReactNode;
  /** What the member can change about the week. */
  settings: ReactNode;
  /** A choice that changes the workouts. */
  children?: ReactNode;
}

/** The weekdays of this week with a saved workout. 0 is Monday. */
function trainedDays(trained: SavedWorkout[]): Set<number> {
  const today = todayIso();
  const monday = addDays(today, -weekdayOf(today));
  return new Set(trained.filter((w) => w.performed_on >= monday && w.performed_on <= today).map((w) => weekdayOf(w.performed_on)));
}

/** Says how a muscle works in swimming, aerobics or cardio, which have no sets. */
function workingWithoutSets(exercises: WeekWorkout['exercises'], muscle: Muscle): string | undefined {
  const exercise = exercises.find((e) => e.sets === 0 && [...e.main, ...e.helping].includes(muscle));
  return exercise && (exercise.plan.id === 'aerobics' ? t('punon gjatë aerobisë') : exercise.plan.kind === 'distance' ? t('punon gjatë notit') : isCardio(exercise.plan.id) ? t('punon gjatë kardios') : t('punon gjatë intervaleve'));
}

/** A training week drawn on the body, with one button per day. */
export function WeekView({ sex, days, workouts, advice, cardio, details, summary, own, start, title, trained, notes, make, pads, offer, settings, children }: Props) {
  const userId = useAuth().user?.id;
  const tour = useTour('week', { isNew: trained?.length === 0, ready: trained !== undefined });
  const done = trainedDays(trained ?? []);
  const today = todayIso();
  const week = planWeek(days, workouts, trained ?? [], today);
  const { complete } = week;
  /** The next workout of this week. When none is left, today. */
  const nextDay = week.next ?? weekdayOf(today);
  /** The chosen weekday, or null for the whole week. */
  const [day, pick] = useState<number | null>(nextDay);
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [view, setView] = useState<'plan' | 'done'>('plan');
  // New training days show the next workout again.
  const [shownDays, setShownDays] = useState(days);
  if (days.join() !== shownDays.join()) {
    setShownDays(days);
    pick(nextDay);
  }

  const workoutOn = (weekday: number): WeekWorkout | undefined => week.workouts[week.days.indexOf(weekday)];
  const selected = day === null ? undefined : workoutOn(day);
  const allExercises = workouts.flatMap((w) => w.exercises);
  const shown = day === null ? allExercises : selected?.exercises ?? [];
  const levels = muscleLevels(shown, day === null ? FULL_WEEK : FULL_DAY);

  const worked = savedThisWeek(trained ?? [], today).flatMap((w) => w.exercises).flatMap(workedSets);
  const workedLevels = muscleLevels(worked, FULL_WEEK);
  const lit = litMuscles(workedLevels);
  const showsDone = view === 'done';
  const next = complete ? null : nextWorkout(days, workouts, trained ?? [], today, lit);

  /** Nothing is left to start, so today says that instead. */
  const rests = complete && day === weekdayOf(today);

  const ownDetails = selected && details?.(selected);

  return (
    <section className="my-week gutter">
      <div className="container">
        <div className="my-week__top">
          <h1 className="title">{title}</h1>
          <button type="button" className="button button--quiet" aria-pressed={day === null} onClick={() => pick(day === null ? nextDay : null)}>{t('Gjithë java')}</button>
        </div>
        <div className="my-week__parts">
          <DayColumns
            label={t('Zgjidh ditën')} today={today} days={week.days} done={done} chosen={day} onPick={pick}
            nameOf={(i) => workoutOn(i)?.name ?? t('Pushim')}
          />
          <div className="my-week__day" aria-live="polite">
            {rests ? (
              <>
                <h2>{t('Java e plotë')}</h2>
                <p>{t('I bëre të gjitha stërvitjet e kësaj jave. Tani pusho.')}</p>
              </>
            ) : (
              <>
                <h2>{day === null ? t('Gjithë java') : selected?.name ?? t('Pushim')}</h2>
                {day !== null && <p>{selected && !ownDetails ? t('{day}, {count} ushtrime', { day: weekdays[day], count: selected.exercises.length }) : weekdays[day]}</p>}
                {children}
                {selected && start?.(selected)}
                {day !== null && !selected && <p>{cardio ?? t('Ditë pushimi. Ecje e lehtë, gjumë dhe ushqim i mirë. Muskuli rritet kur pushon.')}</p>}
              </>
            )}
            {make}
            <div className="pads">{pads}</div>
            {offer}
          </div>
          <div className="my-week__body">
            <Choice label={t('Çfarë tregon trupi')} hideLabel options={bodyViews} value={view} onChange={setView} />
            <MuscleMap
              sex={sex} levels={showsDone ? workedLevels : levels} picked={muscle} onPick={setMuscle} lit={showsDone && complete}
              note={showsDone && <p><Rich text="<b>{lit}</b> nga {all} muskuj" values={{ lit: lit.length, all: ALL_MUSCLES }} /></p>}
            />
            {showsDone && <div className="my-week__next" aria-live="polite">{complete ? <WholeWeek lit={lit.length} /> : next && <Next {...next} />}</div>}
          </div>
          <div className="my-week__more">
            {(day === null || selected) && (
              <div className="card">
                {day === null ? summary ?? <MuscleSets exercises={allExercises} pointOut={own || !advice} /> : selected && (ownDetails ?? <DayRows exercises={selected.exercises} />)}
              </div>
            )}
            <div className="folds">
              <More title={t('Këshilla për këtë javë')}>
                {selected?.intro.map((line) => <p key={line}>{line}</p>)}
                {selected && advice && <p>{typeof advice === 'string' ? advice : advice(selected)}</p>}
                {notes}
                <StopSigns />
              </More>
            </div>
            <div className="my-week__settings">
              <div>
                <h2>{t('Ndrysho')}</h2>
                <button type="button" aria-haspopup="dialog" onClick={() => { if (userId) askTours(userId); tour.start(); }}>{t('Si funksionon?')}</button>
              </div>
              <div className="pads">{settings}</div>
            </div>
          </div>
        </div>
        {muscle && (
          <Suspense>
            <MuscleSheet
              muscle={muscle}
              period={showsDone ? t('Këtë javë') : day === null ? t('Gjithë java') : weekdays[day]}
              sets={setsPerMuscle(showsDone ? worked : shown)[muscle] ?? 0}
              withoutSets={!showsDone ? workingWithoutSets(shown, muscle) : workedLevels[muscle] ? t('punoi gjatë orës') : undefined}
              weekLinks={new Set(allExercises.map((e) => e.link))}
              onClose={() => setMuscle(null)}
            />
          </Suspense>
        )}
        {tour.open && <Tour name="week" onClose={tour.close} />}
      </div>
    </section>
  );
}

const namesOf = (muscles: NextWorkout['lights']) => muscles.map((m) => trackedMuscles[m].toLowerCase()).join(', ');

/** Which muscles the next workout lights. */
const Next = ({ day, workout, lights, main }: NextWorkout) => (
  <>
    <p>{t('Stërvitja tjetër')}</p>
    <h2>{t('{day}: {name}', { day: weekdays[day], name: workout.name })}</h2>
    <p>
      {lights.length === ALL_MUSCLES ? t('Ndez të {all} muskujt.', { all: ALL_MUSCLES })
        : lights.length ? t('Ndez: {muscles}.', { muscles: namesOf(lights) }) : t('Punon përsëri: {muscles}.', { muscles: namesOf(main) })}
    </p>
  </>
);

const WholeWeek = ({ lit }: { lit: number }) => (
  <>
    <h2>{t('Java e plotë')}</h2>
    <p>{lit === ALL_MUSCLES ? t('Të {all} muskujt punuan këtë javë. Tani pusho.', { all: ALL_MUSCLES }) : t('{lit} nga {all} muskuj punuan këtë javë. Tani pusho.', { lit, all: ALL_MUSCLES })}</p>
  </>
);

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
