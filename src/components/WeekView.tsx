import { Suspense, useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { trackedMuscles, type Muscle, type Sex } from '../data/muscles';
import { isCardio } from '../data/ownExtras';
import { isLight } from '../data/activities';
import { isExtra, weekdays } from '../data/plans';
import { inApp } from '../lib/app';
import { addDays, todayIso, weekdayOf } from '../lib/date';
import { lightSetAt } from '../lib/warmUp';
import { askTours } from '../lib/help';
import { lazyPart } from '../lib/lazyPart';
import type { SavedWorkout } from '../lib/training';
import { muscleLevels, setsPerMuscle } from '../lib/volume';
import type { WeekWorkout } from '../lib/week';
import { litMuscles, nextWorkout, planWeek, savedThisWeek, workedSets, type NextWorkout } from '../lib/weekDone';
import legs from '../assets/objects/legs.webp';
import moon from '../assets/objects/moon.webp';
import suitcase from '../assets/objects/suitcase.webp';
import dumbbell from '../assets/sports/fitness-tiny.webp';
import { Choice } from './Choice';
import { DayColumns } from './DayColumns';
import { ExerciseName } from './ExerciseName';
import { ExerciseStill } from './ExerciseStill';
import { Guide, type GuideProps } from './Guide';
import { Icon } from './Icon';
import { More } from './More';
import { StopSigns } from './StopSigns';
import { Tour, useTour } from './Tour';
import { MuscleMap } from './MuscleMap';
import { MuscleSets } from './MuscleSets';
import { Reminders } from './Reminders';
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
  /** What the member can do on a day without a workout, if they want. */
  rest?: (day: number, week: { days: number[]; workouts: WeekWorkout[] }) => ReactNode;
  /** Replaces the list of exercises of a day, for sports that are not only sets. Undefined keeps the list. */
  details?: (workout: WeekWorkout) => ReactNode | undefined;
  /** Replaces the sets for each muscle of the whole week. */
  summary?: ReactNode;
  /** A program the member made, which they can change. */
  own?: boolean;
  /** The button that starts a workout. */
  start?: (workout: WeekWorkout) => ReactNode;
  title: string;
  /** The day the member joined, as yyyy-mm-dd. */
  from?: string;
  /** The member's workouts so far, for the check marks of this week. */
  trained?: SavedWorkout[];
  /** What to know about this week, closed behind one line with the other advice. */
  notes?: ReactNode;
  /** What the message at the top needs to know. */
  guide?: GuideProps;
  /** The way to a program of their own. */
  make?: ReactNode;
  /** Ways to other pages, as pictures. */
  pads: ReactNode;
  /** Something the member can do besides the week, before the pictures. */
  offer?: ReactNode;
  /** What the member can change about the week. */
  settings: ReactNode;
  /** A choice that changes the workouts. */
  children?: ReactNode;
}

/** The weekdays of this week with one of these workouts. 0 is Monday. */
function weekdaysOf(trained: SavedWorkout[]): Set<number> {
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
export function WeekView({ sex, days, workouts, advice, cardio, rest, details, summary, own, start, title, from, trained, notes, guide, make, pads, offer, settings, children }: Props) {
  const userId = useAuth().user?.id;
  const tour = useTour('week', { isNew: trained?.length === 0, ready: trained !== undefined });
  /** Walks get no mark, like rest. */
  const real = trained?.filter((w) => !isLight(w));
  const done = weekdaysOf(real ?? []);
  /** Only these count for the plan, like in the calendar. */
  const counted = weekdaysOf((trained ?? []).filter((w) => !isExtra(w.name)));
  const today = todayIso();
  const monday = addDays(today, -weekdayOf(today));
  const week = planWeek(days, workouts, trained ?? [], today, from);
  const { complete } = week;
  /** The next workout of this week. When none is left, today. */
  const nextDay = week.next ?? weekdayOf(today);
  /** The chosen weekday, or null for the whole week. */
  const [day, pick] = useState<number | null>(nextDay);
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [chosenView, setView] = useState<'plan' | 'done' | null>(null);
  // A full week shows what the body did, until the member chooses.
  const view = chosenView ?? (complete ? 'done' : 'plan');
  const [changing, setChanging] = useState(false);
  const settingsId = useId();
  const [showsMore, setShowsMore] = useState(false);
  const padsId = useId();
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
  const next = complete ? null : nextWorkout(days, workouts, trained ?? [], today, lit, from);

  /** Done and not to be started again. A ready workout on the same day does not count. */
  const finished = day !== null && counted.has(day) && day !== week.next;

  const ownDetails = selected && details?.(selected);
  const hero = day === null ? t('Gjithë java') : selected?.name ?? t('Pushim');

  return (
    <section className="my-week">
      {guide && trained && <Guide {...guide} planned={workouts.filter((w) => w.exercises.length > 0).length} workouts={trained} />}
      <div className="poster week-poster" data-view={view}>
        <div className="week-poster__say" aria-live="polite">
          <h1>{title}</h1>
          <h2 className="poster__hero" data-long={hero.length > 9} data-longest={hero.length > 16}>{hero}</h2>
          <p><Icon name={complete ? 'check' : 'calendar'} />{complete ? t('Java e plotë') : t('Këtë javë: {days} nga {daysPerWeek} ditë', { days: Math.min(counted.size, days.length), daysPerWeek: days.length })}</p>
          <div className="week-poster__do my-week__day">
            {children}
            {selected && (finished ? <div className="week-poster__done"><Icon name="check" />{complete ? t('I bëre të gjitha stërvitjet e kësaj jave. Tani pusho.') : t('E kryer')}</div> : start?.(selected))}
          </div>
        </div>
        <div className="my-week__body">
          <MuscleMap
            sex={sex} levels={showsDone ? workedLevels : levels} picked={muscle} onPick={setMuscle} lit={showsDone && complete}
            note={showsDone && <p><Rich text="<b>{lit}</b> nga {all} muskuj" values={{ lit: lit.length, all: ALL_MUSCLES }} /></p>}
          />
        </div>
        <div className="week-poster__switch">
          <Choice label={t('Çfarë tregon trupi')} hideLabel options={bodyViews} value={view} onChange={setView} />
          <button type="button" className="week-poster__all" aria-pressed={day === null} onClick={() => pick(day === null ? nextDay : null)}>{t('Gjithë java')}</button>
        </div>
        <DayColumns
          label={t('Zgjidh ditën')} today={today} days={week.days} done={done} chosen={day} onPick={pick}
          nameOf={(i) => workoutOn(i)?.name ?? t('Pushim')}
        />
      </div>
      <div className="week-part">
        {inApp && start && <Reminders days={days} trained={real?.map((w) => w.performed_on)} week={monday} left={complete ? [] : week.days.map((d) => addDays(monday, d)).filter((d) => d >= today)} />}
        {make}
        <div className="week-tiles">
          <div className="week-day">
            {day === null ? summary ?? <MuscleSets exercises={allExercises} pointOut={own || !advice} /> : selected ? (
              <>
                <h2>{ownDetails ? weekdays[day] : t('{day}, {count} ushtrime', { day: weekdays[day], count: selected.exercises.length })}</h2>
                {ownDetails ?? <DayRows exercises={selected.exercises} circuit={selected.circuit} />}
              </>
            ) : (
              <>
                <img src={legs} alt="" loading="lazy" />
                <h2>{weekdays[day]}</h2>
                <p>{t('Ditë pushimi. Ecje e lehtë, gjumë dhe ushqim i mirë. Muskuli rritet kur pushon.')}</p>
                {rest?.(day, week)}
              </>
            )}
            {showsDone && <div className="my-week__next" aria-live="polite">{complete ? <WholeWeek lit={lit.length} /> : next && <Next {...next} />}</div>}
            <div className="folds">
              <More title={t('Këshilla për këtë javë')}>
                {selected?.intro.map((line) => <p key={line}>{line}</p>)}
                {selected && advice && <p>{typeof advice === 'string' ? advice : advice(selected)}</p>}
                {day !== null && !selected && cardio && <p>{cardio}</p>}
                {notes}
                <StopSigns />
              </More>
            </div>
          </div>
          <div className="week-more">
            {offer && <div className="pics week-offer">{offer}</div>}
            <button type="button" className="week-more__open" aria-expanded={showsMore} aria-controls={padsId} onClick={() => setShowsMore(!showsMore)}>
              <span className="week-more__looks" aria-hidden="true">{[dumbbell, moon, suitcase].map((image) => <img key={image} src={image} alt="" loading="lazy" />)}</span>
              <b>{t('Diçka tjetër sot?')}</b><Icon name={showsMore ? 'close' : 'more'} />
            </button>
            <div className="pics week-more__pads" id={padsId} data-open={showsMore}>{pads}</div>
          </div>
        </div>
        <div className="my-week__settings">
          <div>
            <button type="button" className="button button--quiet" aria-expanded={changing} aria-controls={settingsId} onClick={() => setChanging(!changing)}><Icon name="edit" />{t('Ndrysho programin')}</button>
            <button type="button" className="button button--quiet button--small" aria-haspopup="dialog" onClick={() => { if (userId) askTours(userId); tour.start(); }}>{t('Si funksionon?')}</button>
          </div>
          <div className="pics" id={settingsId} hidden={!changing}>{settings}</div>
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

/** The exercises of a workout, each one a link to its page. The light set stands with the exercise it comes before. */
export const DayRows = ({ exercises, circuit = false }: Pick<WeekWorkout, 'exercises'> & { circuit?: boolean }) => {
  const light = lightSetAt(exercises.map((e) => e.plan), circuit);
  return (
    <ul className="day-list exercise-rows">
      {exercises.map((e, i) => (
        <li key={e.name}>
          <Link to={e.link}><ExerciseStill id={e.plan.id} /><span><ExerciseName id={e.plan.id} name={e.name} />{i === light && <small>{t('Nis me 1 seri të lehtë')}</small>}</span></Link>
          <span className="exercise-rows__dose"><b>{e.dose}</b>{e.detail && <small>{e.detail}</small>}</span>
        </li>
      ))}
    </ul>
  );
};
