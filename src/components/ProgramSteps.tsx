import { useEffect, useMemo, useState } from 'react';
import { labelOf, levels, soreAreas, sports, type Profile, type ProgramEdit, type SavedHealth } from '../account/options';
import plate from '../assets/bar/plate.webp';
import all from '../assets/muscles/all.webp';
import calendar from '../assets/objects/calendar.webp';
import shield from '../assets/objects/shield.webp';
import stopwatch from '../assets/objects/stopwatch.webp';
import gym from '../assets/places/gym.webp';
import home from '../assets/places/home.webp';
import { bodyAreas } from '../data/bodyAreas';
import { muscleNames } from '../data/muscles';
import { shortWeekdays, weekdays } from '../data/plans';
import { sportLooks } from '../data/sportLooks';
import { splitOf, type SplitId } from '../data/splits';
import { stageOf } from '../lib/program';
import { MOST_EXERCISES, addTo, additions, changeSpot, isClass, lostMuscles, mayRemove, replacements, type Member } from '../lib/programEdits';
import type { Training } from '../lib/progress';
import { siteWeek, type SiteWeek } from '../lib/siteWeek';
import { trainingDaysOf } from '../lib/trainingDays';
import { muscleLevels } from '../lib/volume';
import type { WeekExercise, WeekWorkout } from '../lib/week';
import { ExerciseName, exerciseName } from './ExerciseName';
import { ExerciseStill } from './ExerciseStill';
import { MuscleMap } from './MuscleMap';
import { Sheet } from './Sheet';
import { t } from '../i18n';

type Week = Extract<SiteWeek, { status: 'ready' }>;

interface Props {
  profile: Profile;
  health: SavedHealth | null;
  training: Training;
}

const workoutsOf = (profile: Profile, { health, training }: Pick<Props, 'health' | 'training'>): WeekWorkout[] => {
  const week = siteWeek(profile, health, training);
  return week?.status === 'ready' ? week.workouts : [];
};

/* How the days are split */

interface SplitProps extends Props {
  /** What fits the member, with the suggested one first. */
  choices: SplitId[];
  current: SplitId;
  /** Null for the suggested one, so it changes with the member's answers. */
  onSplit: (split: SplitId | null) => void;
}

export function SplitStep({ profile, health, training, choices, current, onSplit }: SplitProps) {
  const [suggested] = choices;
  const [own, setOwn] = useState(current !== suggested);
  const days = trainingDaysOf(profile);
  const workouts = useMemo(() => workoutsOf({ ...profile, program_edits: [] }, { health, training }), [current]);
  const { name, info, wholeBody } = splitOf(current);
  return (
    <>
      <h1>{t('Si t\'i ndajmë ditët?')}</h1>
      <div className="who-splits" role="group" aria-label={t('Kush e zgjedh ndarjen')}>
        <button type="button" aria-pressed={!own} onClick={() => { setOwn(false); onSplit(null); }}>{t('Zgjidheni ju për mua')}</button>
        <button type="button" aria-pressed={own} onClick={() => setOwn(true)}>{t('E zgjedh vetë')}</button>
      </div>
      <div className="split-show" data-small={own} key={current}>
        <div className="split-days" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
          {days.map((day, i) => <SplitDay key={day} day={day} workout={workouts[i]} wholeBody={wholeBody} small={own} />)}
        </div>
        <div aria-live="polite"><h2>{name}</h2><p>{info}</p></div>
      </div>
      {own && (
        <div className="split-list" role="group" aria-label={t('Ndarjet që të përshtaten')}>
          {choices.map((id) => <button key={id} type="button" aria-pressed={id === current} onClick={() => onSplit(id === suggested ? null : id)}>{splitOf(id).name}</button>)}
        </div>
      )}
    </>
  );
}

/** From this many parts of the body, a workout is for all of it. */
const FULL_BODY = 5;

/** The parts of the body a workout trains, the most important first. */
function areasOf({ exercises }: WeekWorkout, wholeBody: boolean) {
  const areas = bodyAreas
    .map((area) => ({ area, sets: exercises.reduce((sum, e) => sum + (e.main.some((m) => area.muscles.includes(m)) ? e.sets : 0), 0) }))
    .filter((a) => a.sets > 0).sort((a, b) => b.sets - a.sets).map((a) => a.area);
  const legs = areas.some((a) => a.id === 'legs' || a.id === 'glutes');
  const upper = areas.some((a) => a.id === 'chest' || a.id === 'back' || a.id === 'shoulders');
  return areas.length && (wholeBody || (areas.length >= FULL_BODY && legs && upper)) ? 'all' as const : areas;
}

function SplitDay({ day, workout, wholeBody = false, small }: { day: number; workout: WeekWorkout; wholeBody?: boolean; small: boolean }) {
  const areas = areasOf(workout, wholeBody);
  return (
    <div className="split-day" data-rest={!workout.exercises.length} style={{ animationDelay: `${day * 50}ms` }}>
      <b>{shortWeekdays[day]}</b>
      <span>
        {areas === 'all' ? <img className="is-all" src={all} alt={t('Trup i plotë')} />
          : areas.length ? areas.slice(0, small ? 2 : 3).map((a) => <img key={a.id} src={a.image} alt={a.name} />)
            : t('Ecje')}
      </span>
    </div>
  );
}

/** Instead of the split, for sports with classes or rounds. */
export function JumpStep({ jumps, onJumps }: { jumps: boolean; onJumps: (jumps: boolean) => void }) {
  const options = [
    { value: false, still: 'bodySquat', name: t('Pa kërcime'), text: t('Më lehtë për nyjat. Zgjidhe nëse nuk je i sigurt.') },
    { value: true, still: 'boxJump', name: t('Me kërcime'), text: t('Më fort, për trup të mësuar me stërvitje.') },
  ];
  return (
    <>
      <h1>{t('Me kërcime apo pa?')}</h1>
      <div className="jumps" role="group" aria-label={t('Kërcimet')}>
        {options.map(({ value, still, name, text }) => (
          <button key={still} type="button" aria-pressed={jumps === value} onClick={() => onJumps(value)}><ExerciseStill id={still} /><span><b>{name}</b>{text}</span></button>
        ))}
      </div>
    </>
  );
}

/* The program, and why it is this one */

/** Sets that give a muscle its full color, as on "Java ime". */
const FULL_WEEK = 12;

export function ProgramStep({ profile, health, training, week: { workouts, split } }: Props & { week: Week }) {
  // The muscles light up day by day, until the whole week is there.
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (shown >= workouts.length) return;
    const timer = setTimeout(() => setShown(shown + 1), shown ? 550 : 900);
    return () => clearTimeout(timer);
  }, [shown]);
  const days = trainingDaysOf(profile);
  const stage = stageOf(profile, health, training);
  const minutes = Math.max(...workouts.map((w) => w.time?.minutes ?? 0));
  const sore = stage.sore.map((area) => labelOf(soreAreas, area).toLowerCase()).join(', ');
  const atHome = profile.place === 'home';
  const reasons = [
    { image: calendar, title: t('{days} ditë', { days: days.length }), text: days.map((d) => shortWeekdays[d]).join(', ') },
    { image: stopwatch, title: t('Rreth {minutes} min', { minutes }), text: t('me ngrohje') },
    { image: plate, title: labelOf(levels, stage.level), text: stage.easy ? t('fillim i lehtë') : t('niveli yt') },
    { image: atHome ? home : gym, wide: true, title: atHome ? t('Në shtëpi') : t('Në palestër'), text: atHome ? t('me çfarë ke') : t('me pajisje') },
    ...(sore ? [{ image: shield, title: t('Kujdes: {areas}', { areas: sore }), text: t('pa ushtrimet që i ngarkojnë') }] : []),
  ];
  return (
    <>
      <div className="program-step__top">
        <h1>{t('Ky është programi yt, {first_name}', { first_name: profile.first_name })}</h1>
        <p>{split ? splitOf(split).name : labelOf(sports, profile.sport!)}</p>
      </div>
      <div className="program-step__body"><MuscleMap sex={profile.sex} levels={muscleLevels(workouts.slice(0, shown).flatMap((w) => w.exercises), FULL_WEEK)} picked={null} onPick={() => {}} /></div>
      <ul className="program-why">
        {reasons.map(({ image, wide, title, text }, i) => (
          <li key={image} style={{ animationDelay: `${250 + i * 160}ms` }}><img src={image} alt="" data-wide={wide} /><span><b>{title}</b>{text}</span></li>
        ))}
      </ul>
    </>
  );
}

/* Does the member like it? */

/** More than this many minutes over the member's own choice is worth a word. */
const MUCH_LONGER = 5;

const withoutBrackets = (e: WeekExercise) => exerciseName(e.plan.id, e.name).replace(/ \([^)]*\)$/, '');

export function ChangeStep({ profile, health, training, week: { workouts }, onEdits }: Props & { week: Week; onEdits: (edits: ProgramEdit[]) => void }) {
  const edits = profile.program_edits;
  const days = trainingDaysOf(profile);
  const originals = useMemo(() => workoutsOf({ ...profile, program_edits: [] }, { health, training }), []);
  const trains = days.map((_, i) => i).filter((i) => workouts[i].exercises.length);
  // The first day where something can be changed.
  const [at, setAt] = useState(() => trains.find((i) => workouts[i].exercises.some((e) => e.spot)) ?? trains[0]);
  const [open, setOpen] = useState<WeekExercise | 'add' | null>(null);
  /** What the last press did, with the changes before it. */
  const [last, setLast] = useState<{ text: string; before: ProgramEdit[] } | null>(null);
  const workout = workouts[at];
  const member: Member = [profile, health, training];
  const known = new Set(originals[at].exercises.map((e) => e.plan.id));
  const lost = lostMuscles(originals, workouts).map((m) => muscleNames[m].toLowerCase()).join(', ');
  const minutes = workout.time?.minutes ?? profile.minutes;
  const longer = minutes - profile.minutes > MUCH_LONGER;
  const closed = isClass(workout);
  const change = (next: ProgramEdit[], text: string) => { setLast({ text, before: edits }); onEdits(next); setOpen(null); };
  const remove = (e: WeekExercise) => change(changeSpot(edits, workout, e, null), t('U hoq: {name}.', { name: withoutBrackets(e) }));

  return (
    <>
      <h1>{t('A të pëlqen programi?')}</h1>
      <div className="day-tabs" role="group" aria-label={t('Dita')} style={{ gridTemplateColumns: `repeat(${trains.length}, minmax(0, 1fr))` }}>
        {trains.map((i) => (
          <button key={i} type="button" aria-pressed={i === at} aria-label={`${weekdays[days[i]]}, ${workouts[i].name}`} onClick={() => { setAt(i); setLast(null); }}>
            {trains.length > 4 ? shortWeekdays[days[i]] : weekdays[days[i]]}
          </button>
        ))}
      </div>
      <div className="change-step__say">
        <h2>{workout.name}</h2>
        <p data-warn={longer}>{longer ? t('rreth {minutes} min, ti zgjodhe {chosen}', { minutes, chosen: profile.minutes }) : t('rreth {minutes} min', { minutes })}</p>
      </div>
      <ul className="move-rows" key={workout.name} data-many={workout.exercises.length > 6}>
        {workout.exercises.map((e) => (
          <li key={e.plan.id} data-new={!known.has(e.plan.id)}>
            {e.plan.kind === 'clock' && !e.spot ? <span className="still"><img src={sportLooks.aerobics.alone} alt="" /></span> : <ExerciseStill id={e.plan.id} />}
            <span><b><ExerciseName id={e.plan.id} name={e.name} /></b><i>{e.dose}</i></span>
            {Array.isArray(e.spot) ? <button type="button" className="button button--quiet" aria-haspopup="dialog" aria-label={t('Ndërro: {name}', { name: e.name })} onClick={() => setOpen(e)}>{t('Ndërro')}</button>
              : e.spot && <button type="button" className="button button--quiet" aria-label={t('Hiqe: {name}', { name: e.name })} onClick={() => remove(e)}>{t('Hiqe')}</button>}
          </li>
        ))}
      </ul>
      {!closed && workout.exercises.length < MOST_EXERCISES && <button type="button" className="button button--quiet add-move" aria-haspopup="dialog" onClick={() => setOpen('add')}>{t('+ Shto ushtrim')}</button>}
      <div className="change-step__note" role="status">
        {last ? (
          <>
            <p>{lost ? t('Pa punë këtë javë: {muscles}.', { muscles: lost }) : last.text}</p>
            <button type="button" className="button button--quiet" onClick={() => { onEdits(last.before); setLast(null); }}>{t('Ktheje')}</button>
          </>
        ) : <p>{closed ? t('Ora ka radhën e vet, me ritëm dhe pushime.') : t('Nëse diçka nuk të pëlqen, shtyp Ndërro.')}</p>}
      </div>
      {open === 'add' && <AddSheet {...{ workout, member }} onClose={() => setOpen(null)} onAdd={(e) => change(addTo(edits, workout, e.plan.id), t('U shtua: {name}.', { name: withoutBrackets(e) }))} />}
      {open && open !== 'add' && (
        <ReplaceSheet
          {...{ workout, member }} exercise={open} onClose={() => setOpen(null)}
          days={trains.filter((i) => workouts[i].name === workout.name).map((i) => weekdays[days[i]].toLowerCase())}
          onReplace={(e) => change(changeSpot(edits, workout, open, e.plan.id), t('U ndërrua me: {name}.', { name: withoutBrackets(e) }))}
          onRemove={mayRemove(workout, open) ? () => remove(open) : undefined}
        />
      )}
    </>
  );
}

/** Exercises in a window at one time, so it never needs scrolling. */
const PAGE = 6;

function Picks({ options, onPick }: { options: WeekExercise[]; onPick: (e: WeekExercise) => void }) {
  const [page, setPage] = useState(0);
  const pages = Math.ceil(options.length / PAGE);
  return (
    <>
      <div className="picks" key={page}>
        {options.slice(page * PAGE, (page + 1) * PAGE).map((e) => <button key={e.plan.id} type="button" onClick={() => onPick(e)}><ExerciseStill id={e.plan.id} /><span><ExerciseName id={e.plan.id} name={e.name} /></span></button>)}
      </div>
      {pages > 1 && <button type="button" className="button button--quiet picks__more" onClick={() => setPage((page + 1) % pages)}>{t('Shfaq të tjera ({page} nga {pages})', { page: page + 1, pages })}</button>}
    </>
  );
}

interface ReplaceProps {
  exercise: WeekExercise;
  workout: WeekWorkout;
  member: Member;
  /** The weekdays with this workout. */
  days: string[];
  onClose: () => void;
  onReplace: (e: WeekExercise) => void;
  onRemove?: () => void;
}

function ReplaceSheet({ exercise, workout, member, days, onClose, onReplace, onRemove }: ReplaceProps) {
  const options = replacements(exercise, workout, member);
  const name = withoutBrackets(exercise);
  return (
    <Sheet
      title={t('Me cilin ta ndërrojmë?')} className="sheet--picks" onClose={onClose}
      subtitle={<p className="muted">{days.length > 1 ? t('{name}. Vlen për: {days}', { name, days: days.join(', ') }) : name}</p>}
    >
      {options.length ? <Picks options={options} onPick={onReplace} /> : <p>{t('Për këtë lëvizje nuk ka tjetër me çfarë ke.')}</p>}
      {onRemove ? <button type="button" className="button picks__remove" onClick={onRemove}>{t('Hiqe nga programi')}</button>
        : <p className="muted">{isClass(workout) ? t('Në orë mund ta ndërrosh, por jo ta heqësh.') : t('Duhen së paku tri ushtrime, prandaj ky vetëm ndërrohet.')}</p>}
    </Sheet>
  );
}

function AddSheet({ workout, member, onClose, onAdd }: Pick<ReplaceProps, 'workout' | 'member' | 'onClose'> & { onAdd: (e: WeekExercise) => void }) {
  const [area, setArea] = useState(bodyAreas[0].id);
  return (
    <Sheet title={t('Çfarë do të shtosh?')} className="sheet--picks" onClose={onClose}>
      <div className="pick-areas" role="group" aria-label={t('Pjesa e trupit')}>
        {bodyAreas.filter((a) => a.muscles.length).map((a) => <button key={a.id} type="button" aria-pressed={a.id === area} onClick={() => setArea(a.id)}><img src={a.image} alt="" /><small>{a.name}</small></button>)}
      </div>
      <Picks key={area} options={additions(area, workout, member)} onPick={onAdd} />
    </Sheet>
  );
}
