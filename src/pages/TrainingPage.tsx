import { useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import type { Account } from '../account/data';
import type { Profile, SavedHealth } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { keepOpenWorkout, readOpenWorkout, saveWorkout, useWorkouts, withUnit, type OpenWorkout } from '../account/workouts';
import { AddExercises } from '../components/AddExercises';
import { ConfirmBox } from '../components/ConfirmBox';
import { Feelings } from '../components/Feelings';
import { ExerciseFigure, mainMuscles } from '../components/ExerciseFigure';
import { FormError, FormPage } from '../components/FormParts';
import { GuidePlayer } from '../components/GuidePlayer';
import { HoldButton } from '../components/HoldButton';
import { Landing } from '../components/Landing';
import { Pad, padIcons } from '../components/Pad';
import { RecordNote } from '../components/RecordNote';
import { Rhythm } from '../components/Rhythm';
import { Rich } from '../components/Rich';
import { SetRing } from '../components/SetRing';
import { Sheet } from '../components/Sheet';
import { SoundSheet } from '../components/SoundSheet';
import { StopSigns } from '../components/StopSigns';
import { Tape } from '../components/Tape';
import { Tour, useTour } from '../components/Tour';
import { NoteSheet, PlatesSheet, SetSheet, SupersetSheet, ToolsSheet, WarmUpSheet, WorkoutSettings, type Tool } from '../components/WorkoutTools';
import type { ProgramExerciseId } from '../data/fitnessProgram';
import { FIGURE_HUE, figures } from '../data/figures';
import { isCardio } from '../data/ownExtras';
import { isTravel, workoutName } from '../data/plans';
import { doseOf } from '../data/splits';
import { sportLooks } from '../data/sportLooks';
import { dayOf, warmUpTimeline } from '../lib/guide';
import { MOST_OWN_EXERCISES, ownExercise, suggestedDose } from '../lib/ownProgram';
import { stageOf, swapChoices } from '../lib/program';
import { newRecord, workoutsBefore, type NewRecord } from '../lib/records';
import { restSeconds, useRestChoice } from '../lib/restChoice';
import { partnersOf, withoutLonely } from '../lib/superset';
import { firstWeight } from '../lib/effort';
import { weightChange, type WeightChange } from '../lib/progress';
import { comparable, travelling } from '../lib/travel';
import { keepUnit, toShown, useUnit, weightText } from '../lib/units';
import { changedWeight, toolOf } from '../lib/weights';
import {
  doneSets, draftExercise, restAfter, withNextRound, withoutEmptyRound, fieldName, fieldsOf, formatClock, formatField, isClock, lastLogged, mayRemoveSet, nextExercise, nextInSuperset, openSet, openSets, parseField, placeOf, readSet, setText, shownSet, tickSet, toSaved, typeClock, withSet, withWarmUps, workingSets,
  type Draft, type DraftExercise, type DraftSet, type Feeling, type Field, type SavedWorkout,
} from '../lib/training';
import { isLight, lightSetFor, lightSetWaits, moveLightSet, withoutLightSet } from '../lib/warmUp';
import { tapeScale, withGoal } from '../lib/tape';
import { useRest } from '../lib/useRest';
import { useRestSound } from '../lib/useRestSound';
import { useScreenOn } from '../lib/useScreenOn';
import { useSoundChoice } from '../lib/useSoundChoice';
import { useTopOfPage } from '../lib/useTopOfPage';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { mayTrain, programPlan } from '../lib/week';
import { ExerciseName, exerciseName } from '../components/ExerciseName';
import { t } from '../i18n';

/** The kind of a set, said in the line above the tapes. */
const typeWords: Partial<Record<NonNullable<DraftSet['type']>, string>> = { drop: t('Me ulje peshe, menjëherë pas serisë.'), failure: t('Deri në fund.') };

/** A workout that stayed open for longer than this was forgotten, so its length says nothing. */
const LONGEST_MINUTES = 300;

export function TrainingPage() {
  const userId = useAuth().user?.id;
  const { account, error } = useAccount();
  const history = useWorkouts();
  const [opened] = useState(() => (userId ? readOpenWorkout(userId) : null));
  useSportColor(account?.profile?.sport);
  useRoom('training');

  if (!userId || !opened) {
    return (
      <FormPage title={t('Stërvitja')}>
        <p className="lead">{t('Nuk ke stërvitje të hapur. Zgjidh ditën te java jote dhe fillo.')}</p>
        <p><Link className="button button--accent" to="/java-ime">{t('Hap javën time')}</Link></p>
      </FormPage>
    );
  }
  // The workout itself is on this device, so it opens even when the connection fails.
  if ((!account && !error) || (!history.workouts && !history.error)) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  return <OpenTraining userId={userId} opened={opened} account={account} history={history.workouts} />;
}

const reasons: Record<WeightChange, string> = {
  up: t('Dy herë radhazi e arrite numrin më të lartë në çdo seri.'),
  down: t('Dy herë radhazi pesha ishte pak e rëndë. Me më pak, bën përsëritje më të mira.'),
  break: t('Ke bërë pushim mbi dy javë, prandaj nis më lehtë.'),
};

/** The same after one workout, when the member said how it felt. */
const feltReasons: Partial<Record<WeightChange, string>> = {
  up: t('Herën e kaluar e arrite numrin më të lartë në çdo seri dhe the se ishte e lehtë.'),
  down: t('Herën e kaluar nuk e arrite numrin më të ulët dhe the se ishte e rëndë.'),
};

interface Known {
  account: Account | null;
  /** Null when it could not be loaded. */
  history: SavedWorkout[] | null;
}

interface Props extends Known {
  workout: OpenWorkout;
  setWorkout: Dispatch<SetStateAction<OpenWorkout>>;
  /** Forgets the open workout and goes to another page. */
  leave: (to: string, state?: object) => void;
}

/** A workout can hold this many exercises when the member adds some. */
const MOST_EXERCISES = MOST_OWN_EXERCISES + 5;

/** Keeps the workout on this device while it is open. */
function OpenTraining({ userId, opened, ...known }: Known & { userId: string; opened: OpenWorkout }) {
  const navigate = useNavigate();
  const [workout, setWorkout] = useState(opened);
  const closed = useRef(false);
  useEffect(() => { if (!closed.current) keepOpenWorkout(userId, workout); }, [userId, workout]);
  const leave = (to: string, state?: object) => {
    closed.current = true;
    keepOpenWorkout(userId, null);
    navigate(to, { replace: true, state });
  };
  const props = { ...known, workout, setWorkout, leave };
  const { guide, warmedUp, draft } = workout;
  const { profile, health } = known.account ?? {};
  // Without the answers about pain the site can't choose the moves, so the workout only says to warm up.
  if (guide && !warmedUp && profile && mayTrain(health ?? null) && !draft.exercises.some((e) => e.sets.some((s) => s.done))) {
    return <WarmUp minutes={guide.warmUp} draft={draft} profile={profile} health={health ?? null} onEnd={(how) => setWorkout((now) => ({ ...now, warmedUp: how }))} />;
  }
  return workout.draft.exercises.length ? <Training {...props} /> : <EmptyWorkout {...props} />;
}

/** The slow moves before the exercises. */
function WarmUp({ minutes, draft, profile, health, onEnd }: { minutes: number; draft: Draft; profile: Profile; health: SavedHealth | null; onEnd: (how: 'done' | 'skipped') => void }) {
  const segments = useMemo(() => {
    const stage = stageOf(profile, health, { today: draft.date, workouts: [] });
    return warmUpTimeline(minutes, dayOf(draft.exercises), stage, profile.place !== 'home' && !isTravel(draft.name));
    // They stay the same while the warm-up is open.
  }, [draft.id]);
  return (
    <GuidePlayer
      name={t('Ngrohje')} about={t('Lëvizje të lehta që përgatisin trupin. Pastaj hapet stërvitja.')} segments={segments}
      sex={profile.sex} hue={profile.sport ? sportLooks[profile.sport].hue : FIGURE_HUE} skipLabel={t('Kaloje ngrohjen')} onEnd={onEnd}
    />
  );
}

/** Adds or takes out exercises while training. The ones with a ticked set stay. */
function AddToWorkout({ workout: { draft }, setWorkout, account, history, onClose }: Omit<Props, 'leave'> & { onClose: () => void }) {
  const profile = account?.profile;
  const { exercises } = draft;
  if (!profile) return null;
  const stage = stageOf(profile, account.health, { today: draft.date, workouts: history ?? [] });
  const toggle = (id: string) => setWorkout((before) => {
    const now = before.draft.exercises;
    const next = now.some((e) => e.id === id) ? withoutLonely(now.filter((e) => e.id !== id)) : [...now, draftExercise(ownExercise(suggestedDose(id, stage)).plan)];
    const shown = now[before.current];
    return { ...before, draft: { ...before.draft, exercises: next }, current: Math.max(0, next.indexOf(shown)) };
  });
  return (
    <AddExercises
      added={exercises.map((e) => e.id)} most={MOST_EXERCISES} fixed={exercises.filter((e) => e.sets.some((s) => s.done)).map((e) => e.id)} missing={new Set()}
      stage={stage} health={account.health} onToggle={toggle} onClose={onClose}
    />
  );
}

/** A workout without exercises: the member chooses the first one. */
function EmptyWorkout({ leave, ...props }: Props) {
  const [adding, setAdding] = useState(false);
  const { draft } = props.workout;
  const name = workoutName(draft.name);
  // While the list is open, the page behind it stays, also after the first exercise. So the exercises are kept here until it closes.
  const [chosen, setChosen] = useState(props.workout);
  return (
    <FormPage title={name}>
      <p className="lead">{t('Zgjidh ushtrimin e parë. Të tjerët i shton gjatë stërvitjes.')}</p>
      {mayTrain(props.account?.health ?? null) && props.account?.profile
        ? <button type="button" className="button button--accent button--big" aria-haspopup="dialog" onClick={() => setAdding(true)}>{t('Shto ushtrime')}</button>
        : <p>{t('Ushtrimet nuk u hapën. Kontrollo internetin dhe hape prapë faqen.')}</p>}
      <p><button type="button" className="button button--quiet" onClick={() => leave('/java-ime')}>{t('Hidhe stërvitjen')}</button></p>
      {adding && <AddToWorkout {...props} workout={chosen} setWorkout={setChosen} onClose={() => { setAdding(false); props.setWorkout(chosen); }} />}
    </FormPage>
  );
}

function Training({ workout, setWorkout, leave, account, history }: Props) {
  const [asking, setAsking] = useState<'finish' | 'discard' | 'swap' | 'about' | 'tools' | 'sound' | Tool | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  /** A set chosen on the ring. Otherwise the first open one is on the tapes. */
  const [picked, setPicked] = useState<number | null>(null);
  const [missingField, setMissingField] = useState<Field | null>(null);
  /** The main button was let go too early. */
  const [tooShort, setTooShort] = useState(false);
  const { draft, current, rest } = workout;
  const { exercises, timed } = draft;
  const exercise = exercises[current];
  const circuit = draft.circuit || exercise.circuit !== undefined;
  const profile = account?.profile;

  const unit = useUnit();
  const [restChoice, setRestChoice] = useRestChoice();
  const [sound, setSound] = useSoundChoice();
  /** The record that the last ticked set broke. */
  const [record, setRecord] = useState<NewRecord | null>(null);

  const update = (change: Partial<OpenWorkout>) => setWorkout((before) => ({ ...before, ...change }));

  const replaceExercise = (next: DraftExercise, change: Partial<OpenWorkout> = {}) =>
    update({ draft: { ...draft, exercises: exercises.map((e, i) => (i === current ? next : e)) }, ...change });

  const settle = () => { setAsking(null); setPicked(null); setMissingField(null); setTooShort(false); setRecord(null); };
  const goTo = (index: number) => {
    settle();
    update({ current: index });
    window.scrollTo({ top: 0, behavior: 'instant' });
    headingRef.current?.focus({ preventScroll: true });
  };
  const { left, add: addRest } = useRest(rest, (r) => update({ rest: r }));
  const wakeSound = useRestSound(rest, sound);

  // As many rounds as possible, from when the member starts the time.
  const { clock } = workout;
  const { left: clockLeft } = useRest(clock && clock !== 'over' ? clock : null, () => setWorkout((before) => ({ ...before, clock: 'over', draft: withoutEmptyRound(before.draft) })));
  const waiting = timed !== undefined && exercise.circuit !== undefined && !clock;
  // A dark screen would stop the clocks and their sound.
  useScreenOn(left > 0 || clockLeft > 0);

  const travel = isTravel(draft.name);
  const training = { today: draft.date, workouts: history ?? [] };
  const results = comparable(training.workouts, draft.name, profile?.goal);
  const stage = profile ? stageOf(profile, account.health, training) : null;
  const figure = figures[exercise.id];
  const { advice } = exercise;
  const change = !advice && exercise.range && exercise.kind === 'weight' ? weightChange({ ...training, workouts: results }, exercise.id, exercise.range, stage?.careful ?? true) : null;
  const beginner = !stage || stage.level === 'beginner';
  const suggested = advice ? advice.kg : change && changedWeight(exercise.id, change.kg, change.change, beginner);

  const swaps = profile && exercise.slot
    ? swapChoices({ id: exercise.id as ProgramExerciseId, slot: exercise.slot, sets: exercise.sets.length }, exercises.map((e) => e.id), travel ? travelling(profile, 20) : { ...profile, goal: doseOf(draft.name) ?? profile.goal, ...(exercise.circuit && { round: true as const }) }, account.health, training)
    : [];

  const before = history ? lastLogged(results, draft, exercise.id) : undefined;
  const last = before?.sets;
  // With another weight, last time's repetitions say little.
  // Cardio starts at the minutes of the plan, not at last time's.
  const cardio = isCardio(exercise.id);
  const start = suggested ? (advice ? workingSets(exercise) : last)?.map(() => ({ kg: suggested })) : cardio ? undefined : last;
  const { kind, sets } = exercise;
  const working = workingSets(exercise);
  const firstOpen = openSet(exercise);
  const allDone = firstOpen < 0;
  const row = Math.min(picked ?? (allDone ? sets.length - 1 : firstOpen), sets.length - 1);
  const onRing = sets[row];
  const isWarmUp = onRing.type === 'warmup';
  /** Its number among the sets of its kind, from 0. */
  const place = placeOf(sets, row);
  const shown = shownSet(exercise, row, start);
  const onLight = isLight(onRing);
  const light = onLight ? lightSetFor(exercise, parseField(kind, 'kg', shownSet(exercise, sets.findIndex((s) => s.type !== 'warmup'), start).kg ?? '')) : null;
  if (light) {
    shown.kg = onRing.kg ?? (light.weight === undefined ? '' : formatField(kind, 'kg', light.weight));
    shown.reps = onRing.reps ?? String(light.reps);
  }
  /** The light set has its own number of repetitions on the tape. */
  const onTape = light ? { ...exercise, range: undefined, target: String(light.reps) } : exercise;
  for (const field of fieldsOf[kind]) shown[field] = withGoal(onTape, field, shown[field] ?? '');

  // A weight that is already the lightest one needs no light set.
  const startKg = start?.[0]?.kg;
  const pointless = lightSetWaits(exercise) && startKg !== undefined && lightSetFor(exercise, toShown(startKg)) === null;
  useLayoutEffect(() => {
    if (pointless) setWorkout((now) => ({ ...now, draft: { ...now.draft, exercises: now.draft.exercises.map((e, i) => (i === now.current ? withoutLightSet(e) : e)) } }));
  }, [pointless, setWorkout]);

  const replaceSet = (set: DraftSet, change?: Partial<OpenWorkout>) => replaceExercise({ ...exercise, sets: sets.map((s, i) => (i === row ? set : s)) }, change);
  const type = (field: Field, value: string) => {
    const set = { ...onRing, ...shown, [field]: isClock(kind, field) ? typeClock(value) : value };
    setMissingField(null);
    // A ticked set always holds results that can be saved.
    replaceSet({ ...set, done: set.done && 'set' in readSet(exercise, set) });
  };
  const tick = () => {
    const read = readSet(exercise, shown);
    if ('missing' in read) return setMissingField(read.missing);
    settle();
    const ticked = { ...draft, exercises: exercises.map((e, i) => (i === current ? tickSet(e, row, shown) : e)) };
    const after = clockLeft > 0 ? withNextRound(ticked) : ticked;
    // Nothing to rest for after the last set.
    const seconds = openSets(after) > 0 ? restSeconds(restAfter(after, current, row), restChoice, circuit) : 0;
    const partner = isWarmUp ? null : nextInSuperset(after, current);
    // A drop set belongs to the set before it, so nothing comes in between.
    const dropFollows = sets.slice(row + 1).find((s) => !s.done)?.type === 'drop';
    if (history && !isWarmUp && !onRing.done) {
      const { sets: earlier = [] } = toSaved({ ...draft, exercises: [exercise] }, null).exercises[0] ?? {};
      setRecord(newRecord(workoutsBefore(history, { id: draft.id, performed_on: draft.date }), exercise, earlier, read.set));
    }
    update({
      draft: after,
      rest: seconds > 0 ? { endsAt: Date.now() + seconds * 1000, seconds } : null,
      // In a circuit, every set is followed by the next exercise.
      ...(circuit && !isWarmUp && { current: nextExercise(after, current) ?? current }),
      ...(partner !== null && !dropFollows && { current: partner }),
    });
  };

  const next = nextExercise(draft, current);
  const anyDone = exercises.some((e) => doneSets(e) > 0);
  /** Also after a warm-up set alone. */
  const warmedUp = workout.warmedUp === 'done' || anyDone || exercises.some((e) => e.sets.some((s) => s.done));
  const missing = openSets(draft);
  // Not over a timed round, whose button starts the time first.
  const tour = useTour('workout', { isNew: history?.length === 0, ready: history !== null && !waiting && !anyDone && asking === null });

  // Set before the question, so thinking about the answer doesn't make the workout longer.
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  useTopOfPage(finishedAt);
  const feeling = useRef<Feeling>(null);
  const finish = useSubmit(async () => {
    const minutes = Math.max(1, Math.round(((finishedAt ?? Date.now()) - workout.startedAt) / 60000));
    await saveWorkout({ ...toSaved(draft, minutes > LONGEST_MINUTES ? null : minutes), ...(feeling.current && { feeling: feeling.current }) });
    leave(`/kalendari/${draft.id}/${workout.guide ? `zgjatjet?minuta=${workout.guide.coolDown}` : 'permbledhja'}`, { saved: true });
  });
  // Only a personal program, also one the member made, uses the answer.
  const personal = exercises.some((e) => e.slot || e.own);
  const end = () => (personal ? setFinishedAt(Date.now()) : void finish.submit());
  const askToFinish = () => (missing ? setAsking('finish') : end());
  const problem = <FormError message={finish.error && `${finish.error} ${t('Stërvitja është ende në këtë pajisje.')}`} />;

  if (finishedAt !== null) {
    const answer = (value: Feeling | null) => { feeling.current = value; void finish.submit(); };
    return (
      <FormPage title={t('Bravo, e mbarove stërvitjen')}>
        <p className="lead">{t('Si ishte? Sipas kësaj e përshtatim stërvitjen e ardhshme.')}</p>
        <Feelings busy={finish.busy} onPick={answer} />
        {problem}
        <div className="form__buttons">
          <button type="button" className="button button--quiet" disabled={finish.busy} onClick={() => answer(null)}>{t('Ruaje pa përgjigje')}</button>
          <button type="button" className="button button--quiet" disabled={finish.busy} onClick={() => { setFinishedAt(null); setAsking(null); }}>{t('Kthehu te stërvitja')}</button>
        </div>
      </FormPage>
    );
  }

  const setName = (i: number) => cardio ? t('Koha') : `${sets[i].type === 'warmup' ? t('Ngrohja') : circuit ? t('Raundi') : t('Seria')} ${placeOf(sets, i) + 1}`;
  /** Nothing to compare with: the member never lifted this, and has not chosen a weight yet. */
  const isFirst = history !== null && kind === 'weight' && !isWarmUp && !exercise.optionalWeight && !last && !suggested && !shown.kg;
  const lineOf = () => {
    if (missingField) return missingField === 'kg' ? <><b>{t('Zgjidh peshën')}</b>{t('Rrëshqite shiritin ose shkruaje.')}</> : t('Rrëshqit te numri yt.');
    if (waiting) return t('Rrethi me kohë, {timed} minuta. Nise kur të jesh gati.', { timed });
    if (tooShort && !allDone) return t('Mbaje butonin shtypur.');
    if (exercise.circuit && clockLeft) return t('Raundi {n}. Edhe {time}.', { n: place + 1, time: formatClock(clockLeft) });
    if (clock === 'over' && !allDone) return t('Koha mbaroi. Mbaroje këtë raund.');
    if (picked === null && allDone) return next === null ? t('I mbarove të gjitha.') : t('Pastaj: {name}', { name: exerciseName(exercises[next].id, exercises[next].name) });
    if (onLight && !onRing.done) {
      if (workout.warmedUp === 'done') return shown.kg ? t('Tani një seri e lehtë me këtë ushtrim.') : t('Tani një seri e lehtë, me më pak se gjysmën e peshës që do të përdorësh.');
      return shown.kg ? t('Ngrohu, pastaj bëj një seri të lehtë.') : t('Ngrohu, pastaj bëj një seri të lehtë, me më pak se gjysmën e peshës që do të përdorësh.');
    }
    if (isWarmUp) return t('Ngrohja {n} nga {sets}. Lehtë, pa u lodhur.', { n: place + 1, sets: sets.length - working.length });
    const count = { n: place + 1, sets: working.length };
    const partners = partnersOf(exercises, exercise);
    const says = [
      cardio ? `${exercise.target}.` : circuit ? t('Raundi {n} nga {sets}.', count) : t('Seria {n} nga {sets}.', count),
      onRing.type && typeWords[onRing.type],
      onRing.done && onRing.rpe && `RPE ${onRing.rpe}.`,
      partners.length > 0 && t('Superseri me {names}.', { names: partners.map((e) => exerciseName(e.id, e.name).replace(/ \([^)]*\)$/, '')).join(', ') }),
    ].filter(Boolean);
    const where = says.join(' ');
    if (says.length > 1) return where;
    if (isFirst && stage) return `${warmedUp ? '' : `${t('Ngrohu më parë.')} `}${firstWeight(stage)}`;
    if (!warmedUp && workout.intro.length) return `${where} ${t('Ngrohu më parë.')}`;
    if (suggested) return `${where} ${t('Sot provo {suggested}.', { suggested: weightText(suggested) })}`;
    if (last?.[place]) return `${where} ${t('Herën e kaluar:')} ${setText(kind, last[place])}`;
    return where;
  };

  const arrow = 'M5 12h14M13 6l6 6-6 6';
  const check = 'M5 12.5l4.5 4.5L19 7.5';
  const mainButton = () => {
    // A set that is already ticked is being looked at again.
    if (picked !== null && onRing.done) return { label: t('Vazhdo'), word: t('Vazhdo'), icon: arrow, press: settle, look: 'is-done' };
    if (waiting) return { label: t('Nis kohën'), word: t('Nis'), icon: 'M8 5l11 7-11 7z', press: () => update({ clock: { endsAt: Date.now() + timed * 60_000, seconds: timed * 60 } }) };
    if (allDone) return next === null ? { label: t('Mbaro stërvitjen'), word: t('Mbaro'), icon: 'M7 21V4M7 5c5-3 7 3 12 0v9c-5 3-7-3-12 0', press: askToFinish } : { label: t('Ushtrimi tjetër'), word: t('Tjetri'), icon: arrow, press: () => goTo(next) };
    if (left && picked === null) return { label: t('Kalo pushimin'), word: t('Kalo'), press: () => update({ rest: null }), look: 'is-rest' };
    return { label: t('{name} u krye', { name: setName(row) }), word: t('E bëra'), icon: check, press: tick, hold: 'set' in readSet(exercise, shown) };
  };
  const main = mainButton();
  const resting = main.look === 'is-rest';
  const inRound = circuit || timed !== undefined;
  const removeExercise = () => {
    const rest = withoutLonely(exercises.filter((e) => e !== exercise));
    settle();
    update({ draft: moveLightSet(draft, { ...draft, exercises: rest }), current: Math.min(current, Math.max(0, rest.length - 1)), rest: null });
  };
  const note = exercise.note || before?.note;
  const aboutWaits = (!anyDone && workout.intro.length > 0) || Boolean(suggested) || Boolean(advice?.why);

  return (
    <section className="training workout gutter" onClick={wakeSound} onTouchEnd={wakeSound}>
      <title>{`${workoutName(draft.name)}, Trupi365`}</title>
      <ol className="workout__steps" aria-label={t('Ushtrimet')}>
        {exercises.map((e, i) => {
          const done = doneSets(e);
          return (
            <li key={e.id}>
              <button type="button" aria-current={i === current ? 'step' : undefined} aria-label={t('{n}. {name}, {done} nga {sets} seri', { n: i + 1, name: exerciseName(e.id, e.name), done, sets: workingSets(e).length })} onClick={() => goTo(i)}>
                <span><i style={{ width: `${(done / workingSets(e).length) * 100}%` }} /></span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="workout__columns">
        <div className="workout__figure">
          <ExerciseFigure id={exercise.id} name={exerciseName(exercise.id, exercise.name)} sex={profile?.sex ?? 'f'} hue={profile?.sport ? sportLooks[profile.sport].hue : FIGURE_HUE} />
          <button type="button" className="button button--quiet workout__about" data-waiting={aboutWaits} aria-haspopup="dialog" aria-label={t('Rreth ushtrimit')} onClick={() => setAsking('about')}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 11v7M12 6v.01" /></svg>
          </button>
          <button type="button" className="button button--quiet workout__tools" aria-haspopup="dialog" onClick={() => setAsking('tools')}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h7M17 7h3M14 4v6M4 17h3M13 17h7M10 14v6" /></svg>
            {t('Mjetet')}
          </button>
          {record && <RecordNote record={record} />}
        </div>

        <div className="workout__work">
          <h1 ref={headingRef} tabIndex={-1}><ExerciseName id={exercise.id} name={exercise.name} /></h1>
          <p className={missingField || tooShort ? 'workout__line is-wrong' : 'workout__line'} role="status">{lineOf()}</p>
          {note && <button type="button" className="workout__note" aria-haspopup="dialog" onClick={() => setAsking('note')}><svg viewBox="0 0 48 48" aria-hidden="true"><path d={padIcons.pen} /></svg><span>{note}</span></button>}

          {fieldsOf[kind].map((field) => (
            <Tape
              key={`${exercise.id}-${field}`} scale={tapeScale(onTape, field)} text={shown[field] ?? ''} value={parseField(kind, field, shown[field] ?? '')}
              unit={exercise.perSide && field === 'reps' ? t('për çdo anë') : isClock(kind, field) ? t('min') : fieldName(field)}
              label={`${setName(row)}, ${isClock(kind, field) ? t('koha në minuta dhe sekonda') : fieldName(field)}`}
              format={(value) => formatField(kind, field, value)} inputMode={field === 'kg' ? 'decimal' : 'numeric'}
              placeholder={field === 'kg' && exercise.optionalWeight ? '0' : undefined}
              wrong={missingField === field} onChange={(value) => type(field, value)}
            />
          ))}

          <div className="workout__act">
            {resting ? <button type="button" className="workout__seconds" aria-label={t('Hiq 15 sekonda')} onClick={() => addRest(-15)}>−15</button>
              : picked !== null && onRing.done ? <Pad label={t('Hiqe')} icon={padIcons.undo} onClick={() => { replaceSet({ ...onRing, done: false }); settle(); }} />
              : allDone && cardio ? <span />
              : allDone ? <Pad label={circuit ? t('Shto raund') : t('Shto seri')} icon={padIcons.plus} onClick={() => replaceExercise({ ...exercise, sets: [...sets, { done: false }] })} />
              : onLight ? <Pad label={t('Kaloje')} icon={padIcons.skip} onClick={() => { replaceExercise(withoutLightSet(exercise)); settle(); }} />
              : swaps.length > 0 ? <Pad label={t('Ndërro')} icon={padIcons.switch} aria-haspopup="dialog" onClick={() => setAsking('swap')} /> : <span />}
            <SetRing
              sets={sets} row={picked === null && allDone ? -1 : row} rest={resting && rest ? left / rest.seconds : null} onPick={(i) => { setMissingField(null); setPicked(i === firstOpen ? null : i); }}
              nameOf={(i) => (sets[i].done ? t('{name} u krye', { name: setName(i) }) : setName(i))}
            >
              <HoldButton className={`set-ring__button ${main.look ?? ''}`.trim()} aria-label={main.label} disabled={finish.busy} hold={main.hold ?? false} onPress={main.press} onShort={() => setTooShort(true)}>
                {main.icon && <svg key={main.icon} viewBox="0 0 24 24" aria-hidden="true"><path d={main.icon} pathLength="100" /></svg>}
                {resting && <output role="timer">{formatClock(left)}</output>}
                <b>{main.word}</b>
                {main.hold && <small>{t('mbaje')}</small>}
                {!resting && left > 0 && <output role="timer">{formatClock(left)}</output>}
              </HoldButton>
            </SetRing>
            {resting ? <button type="button" className="workout__seconds" aria-label={t('Shto 15 sekonda')} onClick={() => addRest(15)}>+15</button>
              : main.press === askToFinish ? <span />
              : <Pad label={t('Mbaro')} icon={padIcons.flag} aria-haspopup="dialog" disabled={finish.busy} onClick={() => (anyDone ? askToFinish() : setAsking('discard'))} />}
          </div>

          <button type="button" className="workout__stop" aria-haspopup="dialog" onClick={() => setAsking('about')}><Rich text="Dhimbje ose marramendje? <b>Ndalo.</b>" /></button>
          {!history && <p className="muted">{t('Rezultatet e kaluara nuk u hapën. Kontrollo internetin. Mund të vazhdosh dhe të shënosh.')}</p>}
          {finish.busy && <p className="muted" role="status">{t('Po ruhet…')}</p>}
          {problem}
        </div>
      </div>

      {tour.open && <Tour name="workout" onClose={tour.close} />}
      {asking === 'about' && (
        <Sheet title={exerciseName(exercise.id, exercise.name)} className="sheet--workout" onClose={() => setAsking(null)}>
          <StopSigns />
          <dl>
            <div><dt>{workoutName(draft.name)}</dt><dd>{!cardio && `${working.length} × `}{exercise.target}{exercise.perSide && <> {t('për çdo anë')}</>}</dd></div>
            {mainMuscles(exercise.id) && <div><dt>{t('Muskujt')}</dt><dd>{mainMuscles(exercise.id)}</dd></div>}
            {last && <div><dt>{t('Herën e kaluar')}</dt><dd>{last.map((set, i) => <span key={i}>{setText(kind, set)}</span>)}</dd></div>}
          </dl>
          {figure?.first && <div className="sheet__rhythm"><h3>{t('Frymëmarrja')}</h3><Rhythm figure={figure} /></div>}
          {figure?.lands && <div className="sheet__rhythm"><h3>{t('Zbritja')}</h3><Landing /></div>}
          {advice?.why && <p>{advice.kg && <b>{t('Sot provo {suggested}.', { suggested: weightText(advice.kg) })}</b>} {advice.why}</p>}
          {change && suggested && <p><b>{t('Sot provo {suggested}.', { suggested: weightText(suggested) })}</b> {(change.felt && feltReasons[change.change]) || (change.travelled && t('Mbi dy javë ke bërë vetëm stërvitje udhëtimi, prandaj nis më lehtë.')) || reasons[change.change]}</p>}
          {lightSetWaits(exercise) && <p><b>{t('Një seri e lehtë në fillim.')}</b> {t('Me pak peshë dhe më shumë përsëritje, muskujt përgatiten për këtë lëvizje. Nuk numërohet te rezultatet.')}</p>}
          {workout.intro.map((line) => <p key={line}>{line}</p>)}
          {/* Also here, because the rest clock and the light set take the place of its button. */}
          {swaps.length > 0 && <button type="button" className="button button--quiet" onClick={() => setAsking('swap')}>{t('Ndërro ushtrimin')}</button>}
        </Sheet>
      )}
      {asking === 'swap' && (
        <Sheet title={t('Ndërro ushtrimin')} subtitle={<p>{t('Vetëm për sot.')}</p>} className="sheet--workout" onClose={() => setAsking(null)}>
          {doneSets(exercise) > 0 && <p><b>{t('Seritë që ke shënuar për këtë ushtrim fshihen.')}</b></p>}
          <ul className="swap">
            {swaps.map((item) => {
              const plan = exercise.circuit ? { ...programPlan(item), circuit: exercise.circuit, rest: exercise.rest } : programPlan(item);
              return (
                <li key={item.id}>
                  <button type="button" onClick={() => {
                    const swapped = { ...draftExercise(plan), ...(exercise.superset !== undefined && { superset: exercise.superset }) };
                    update({ draft: moveLightSet(draft, { ...draft, exercises: exercises.map((e, i) => (i === current ? swapped : e)) }), rest: null });
                    settle();
                  }}>
                    <b><ExerciseName id={plan.id} name={plan.name} /></b><small>{plan.target}{plan.perSide && <> {t('për çdo anë')}</>}</small>
                  </button>
                </li>
              );
            })}
          </ul>
        </Sheet>
      )}
      {asking === 'tools' && (
        <ToolsSheet
          exercise={exercise} inRound={inRound} barbell={kind === 'weight' && toolOf(exercise.id) === 'barbell'} noteWaits={!exercise.note && Boolean(before?.note)}
          canAdd={Boolean(profile) && mayTrain(account?.health ?? null)} others={exercises.length > 1} onOpen={setAsking} onClose={() => setAsking(null)}
        />
      )}
      {asking === 'set' && (
        <SetSheet
          title={setName(row)} exercise={exercise} set={onRing} onClose={() => setAsking(null)}
          onChange={(change) => {
            const next = withSet(exercise, row, change);
            replaceExercise(next.exercise);
            setPicked(next.index === openSet(next.exercise) ? null : next.index);
          }}
          onRemove={mayRemoveSet(exercise, onRing) ? () => { replaceExercise({ ...exercise, sets: sets.filter((_, i) => i !== row) }); settle(); } : undefined}
        />
      )}
      {asking === 'note' && <NoteSheet exercise={exercise} before={before?.note} onChange={(text) => replaceExercise({ ...exercise, note: text || undefined })} onClose={() => setAsking(null)} />}
      {asking === 'warmup' && <WarmUpSheet exercise={exercise} last={start} onAdd={(added) => { replaceExercise(withWarmUps(exercise, added)); settle(); }} onClose={() => setAsking(null)} />}
      {asking === 'plates' && <PlatesSheet exercise={exercise} last={start} onClose={() => setAsking(null)} />}
      {asking === 'superset' && <SupersetSheet exercises={exercises} id={exercise.id} onChange={(next) => update({ draft: { ...draft, exercises: next } })} onClose={() => setAsking(null)} />}
      {asking === 'add' && <AddToWorkout {...{ workout, setWorkout, account, history }} onClose={() => setAsking(null)} />}
      {asking === 'settings' && (
        <WorkoutSettings
          rest={restChoice} onRest={(value) => { setRestChoice(value); if (value === 0) update({ rest: null }); }} soundOn={sound !== null} onSound={() => setAsking('sound')} onClose={() => setAsking(null)}
          unit={unit} onUnit={(next) => { keepUnit(next); setWorkout((now) => withUnit(now, next)); }}
        />
      )}
      {asking === 'sound' && <SoundSheet value={sound} onChange={setSound} canBeOff onClose={() => setAsking('settings')} />}
      {asking === 'remove' && (
        <Sheet title={t('Hiq ushtrimin')} className="sheet--workout" onClose={() => setAsking(null)}>
          <ConfirmBox label={t('Hiq ushtrimin')} no={t('Jo, mbaje')} yes={t('Po, hiqe')} danger onNo={() => setAsking(null)} onYes={removeExercise}>
            <b>{exerciseName(exercise.id, exercise.name)}</b> {doneSets(exercise) > 0 ? t('Seritë që ke shënuar për këtë ushtrim fshihen.') : t('Vetëm për sot.')}
          </ConfirmBox>
        </Sheet>
      )}
      {asking === 'finish' && (
        <Sheet title={t('Mbaro stërvitjen')} className="sheet--workout" onClose={() => setAsking(null)}>
          <ConfirmBox label={t('Mbaro stërvitjen')} no={t('Vazhdo stërvitjen')} yes={t('Mbaro dhe ruaj')} onNo={() => setAsking(null)} onYes={() => { setAsking(null); end(); }}>
            <b>{missing === 1 ? t('Ke edhe 1 seri pa shënuar.') : t('Ke edhe {missing} seri pa shënuar.', { missing })}</b> {t('Ruhen vetëm seritë e shënuara.')}
          </ConfirmBox>
          <button type="button" className="workout__discard" onClick={() => setAsking('discard')}>{t('Hidhe stërvitjen')}</button>
        </Sheet>
      )}
      {asking === 'discard' && (
        <Sheet title={t('Hidhe stërvitjen')} className="sheet--workout" onClose={() => setAsking(null)}>
          <ConfirmBox label={t('Hidhe stërvitjen')} no={t('Jo, mbaje')} yes={t('Po, hidhe')} danger onNo={() => setAsking(null)} onYes={() => leave('/java-ime')}>
            <b>{t('Ta hedhim këtë stërvitje?')}</b> {anyDone ? t('Seritë e shënuara humbin.') : t('Nuk ke shënuar ende asnjë seri.')}
          </ConfirmBox>
        </Sheet>
      )}
    </section>
  );
}
