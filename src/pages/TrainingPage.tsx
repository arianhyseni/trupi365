import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import type { Account } from '../account/data';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { keepOpenWorkout, readOpenWorkout, saveWorkout, useWorkouts, type OpenWorkout } from '../account/workouts';
import { ConfirmBox } from '../components/ConfirmBox';
import { Feelings } from '../components/Feelings';
import { ExerciseFigure, mainMuscles } from '../components/ExerciseFigure';
import { FormError, FormPage } from '../components/FormParts';
import { HoldButton } from '../components/HoldButton';
import { Pad, padIcons } from '../components/Pad';
import { Rich } from '../components/Rich';
import { SetRing } from '../components/SetRing';
import { Sheet } from '../components/Sheet';
import { StopSigns } from '../components/StopSigns';
import { Tape } from '../components/Tape';
import { Tour, useTour } from '../components/Tour';
import type { ProgramExerciseId } from '../data/fitnessProgram';
import { FIGURE_HUE } from '../data/figures';
import { isCardio } from '../data/ownExtras';
import { isTravel, workoutName } from '../data/plans';
import { doseOf } from '../data/splits';
import { sportLooks } from '../data/sportLooks';
import { stageOf, swapChoices } from '../lib/program';
import { firstWeight } from '../lib/effort';
import { weightChange, type WeightChange } from '../lib/progress';
import { comparable, travelling } from '../lib/travel';
import { formatNumber } from '../lib/text';
import { changedWeight } from '../lib/weights';
import {
  doneSets, draftExercise, restAfter, withNextRound, withoutEmptyRound, fieldNames, fieldsOf, formatClock, formatField, isClock, lastTime, nextExercise, openSets, parseField, readSet, setText, shownSet, tickSet, toSaved, typeClock,
  type DraftExercise, type DraftSet, type Feeling, type Field, type SavedWorkout,
} from '../lib/training';
import { tapeScale, withGoal } from '../lib/tape';
import { useRest } from '../lib/useRest';
import { useTopOfPage } from '../lib/useTopOfPage';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { programPlan } from '../lib/week';
import { ExerciseName, exerciseName } from '../components/ExerciseName';
import { t } from '../i18n';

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
  return <Training userId={userId} opened={opened} account={account} history={history.workouts} />;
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

interface Props {
  userId: string;
  opened: OpenWorkout;
  account: Account | null;
  /** Null when it could not be loaded. */
  history: SavedWorkout[] | null;
}

function Training({ userId, opened, account, history }: Props) {
  const navigate = useNavigate();
  const [workout, setWorkout] = useState(opened);
  const [asking, setAsking] = useState<'finish' | 'discard' | 'swap' | 'about' | null>(null);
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

  const update = (change: Partial<OpenWorkout>) => setWorkout((before) => ({ ...before, ...change }));
  const closed = useRef(false);
  useEffect(() => { if (!closed.current) keepOpenWorkout(userId, workout); }, [userId, workout]);

  const replaceExercise = (next: DraftExercise, change: Partial<OpenWorkout> = {}) =>
    update({ draft: { ...draft, exercises: exercises.map((e, i) => (i === current ? next : e)) }, ...change });

  const settle = () => { setAsking(null); setPicked(null); setMissingField(null); setTooShort(false); };
  const goTo = (index: number) => {
    settle();
    update({ current: index });
    window.scrollTo({ top: 0, behavior: 'instant' });
    headingRef.current?.focus({ preventScroll: true });
  };
  const { left, add: addRest } = useRest(rest, (r) => update({ rest: r }));

  // As many rounds as possible, from when the member starts the time.
  const { clock } = workout;
  const { left: clockLeft } = useRest(clock && clock !== 'over' ? clock : null, () => setWorkout((before) => ({ ...before, clock: 'over', draft: withoutEmptyRound(before.draft) })));
  const waiting = timed !== undefined && exercise.circuit !== undefined && !clock;

  const travel = isTravel(draft.name);
  const training = { today: draft.date, workouts: history ?? [] };
  const results = comparable(training.workouts, draft.name, profile?.goal);
  const stage = profile ? stageOf(profile, account.health, training) : null;
  const change = exercise.range && exercise.kind === 'weight' ? weightChange({ ...training, workouts: results }, exercise.id, exercise.range, stage?.careful ?? true) : null;
  const beginner = !stage || stage.level === 'beginner';
  const suggested = change && changedWeight(exercise.id, change.kg, change.change, beginner);

  const swaps = profile && exercise.slot
    ? swapChoices({ id: exercise.id as ProgramExerciseId, slot: exercise.slot, sets: exercise.sets.length }, exercises.map((e) => e.id), travel ? travelling(profile, 20) : { ...profile, goal: doseOf(draft.name) ?? profile.goal, ...(exercise.circuit && { round: true as const }) }, account.health, training)
    : [];

  const last = history ? lastTime(results, draft, exercise.id) : undefined;
  // With another weight, last time's repetitions say little.
  // Cardio starts at the minutes of the plan, not at last time's.
  const cardio = isCardio(exercise.id);
  const start = suggested ? last?.map(() => ({ kg: suggested })) : cardio ? undefined : last;
  const { kind, sets } = exercise;
  const firstOpen = sets.findIndex((s) => !s.done);
  const allDone = firstOpen < 0;
  const row = Math.min(picked ?? (allDone ? sets.length - 1 : firstOpen), sets.length - 1);
  const onRing = sets[row];
  const shown = shownSet(exercise, row, start);
  for (const field of fieldsOf[kind]) shown[field] = withGoal(exercise, field, shown[field] ?? '');

  const replaceSet = (set: DraftSet, change?: Partial<OpenWorkout>) => replaceExercise({ ...exercise, sets: sets.map((s, i) => (i === row ? set : s)) }, change);
  const type = (field: Field, value: string) => {
    const set = { ...shown, done: onRing.done, [field]: isClock(kind, field) ? typeClock(value) : value };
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
    const seconds = openSets(after) > 0 ? restAfter(after, exercise) : 0;
    update({
      draft: after,
      rest: seconds > 0 ? { endsAt: Date.now() + seconds * 1000, seconds } : null,
      // In a circuit, every set is followed by the next exercise.
      ...(circuit && { current: nextExercise(after, current) ?? current }),
    });
  };

  const next = nextExercise(draft, current);
  const anyDone = exercises.some((e) => doneSets(e) > 0);
  const missing = openSets(draft);
  // Not over a timed round, whose button starts the time first.
  const tour = useTour('workout', { isNew: history?.length === 0, ready: history !== null && !waiting && !anyDone && asking === null });

  const leave = (to: string, state?: object) => {
    closed.current = true;
    keepOpenWorkout(userId, null);
    navigate(to, { replace: true, state });
  };
  // Set before the question, so thinking about the answer doesn't make the workout longer.
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  useTopOfPage(finishedAt);
  const feeling = useRef<Feeling>(null);
  const finish = useSubmit(async () => {
    const minutes = Math.max(1, Math.round(((finishedAt ?? Date.now()) - workout.startedAt) / 60000));
    await saveWorkout({ ...toSaved(draft, minutes > LONGEST_MINUTES ? null : minutes), ...(feeling.current && { feeling: feeling.current }) });
    leave('/kalendari', { saved: workoutName(draft.name) });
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

  const setName = (i: number) => cardio ? t('Koha') : `${circuit ? t('Raundi') : t('Seria')} ${i + 1}`;
  /** Nothing to compare with: the member never lifted this, and has not chosen a weight yet. */
  const isFirst = history !== null && kind === 'weight' && !exercise.optionalWeight && !last && !suggested && !shown.kg;
  const lineOf = () => {
    if (missingField) return missingField === 'kg' ? isFirst && stage ? firstWeight(stage) : t('Rrëshqit te pesha jote.') : t('Rrëshqit te numri yt.');
    if (waiting) return t('Rrethi me kohë, {timed} minuta. Nise kur të jesh gati.', { timed });
    if (tooShort && !allDone) return t('Mbaje butonin shtypur.');
    if (exercise.circuit && clockLeft) return t('Raundi {n}. Edhe {time}.', { n: row + 1, time: formatClock(clockLeft) });
    if (clock === 'over' && !allDone) return t('Koha mbaroi. Mbaroje këtë raund.');
    if (picked === null && allDone) return next === null ? t('I mbarove të gjitha.') : t('Pastaj: {name}', { name: exerciseName(exercises[next].id, exercises[next].name) });
    const place = cardio ? `${exercise.target}.` : circuit ? t('Raundi {n} nga {sets}.', { n: row + 1, sets: sets.length }) : t('Seria {n} nga {sets}.', { n: row + 1, sets: sets.length });
    if (isFirst && stage) return `${anyDone ? '' : `${t('Ngrohu më parë.')} `}${firstWeight(stage)}`;
    if (!anyDone && workout.intro.length) return `${place} ${t('Ngrohu më parë.')}`;
    if (suggested) return `${place} ${t('Sot provo {suggested}\u00a0kg.', { suggested: formatNumber(suggested) })}`;
    if (last?.[row]) return `${place} ${t('Herën e kaluar:')} ${setText(kind, last[row])}`;
    return place;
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
  const aboutWaits = (!anyDone && workout.intro.length > 0) || Boolean(suggested);

  return (
    <section className="training workout gutter">
      <title>{`${workoutName(draft.name)}, Trupi365`}</title>
      <ol className="workout__steps" aria-label={t('Ushtrimet')}>
        {exercises.map((e, i) => {
          const done = doneSets(e);
          return (
            <li key={e.id}>
              <button type="button" aria-current={i === current ? 'step' : undefined} aria-label={t('{n}. {name}, {done} nga {sets} seri', { n: i + 1, name: exerciseName(e.id, e.name), done, sets: e.sets.length })} onClick={() => goTo(i)}>
                <span><i style={{ width: `${(done / e.sets.length) * 100}%` }} /></span>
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
        </div>

        <div className="workout__work">
          <h1 ref={headingRef} tabIndex={-1}><ExerciseName id={exercise.id} name={exercise.name} /></h1>
          <p className={missingField || tooShort ? 'workout__line is-wrong' : 'workout__line'} role="status">{lineOf()}</p>

          {fieldsOf[kind].map((field) => (
            <Tape
              key={`${exercise.id}-${field}`} scale={tapeScale(exercise, field)} text={shown[field] ?? ''} value={parseField(kind, field, shown[field] ?? '')}
              unit={exercise.perSide && field === 'reps' ? t('për çdo anë') : isClock(kind, field) ? t('min') : fieldNames[field]}
              label={`${setName(row)}, ${isClock(kind, field) ? t('koha në minuta dhe sekonda') : fieldNames[field]}`}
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
            <div><dt>{workoutName(draft.name)}</dt><dd>{!cardio && `${sets.length} × `}{exercise.target}{exercise.perSide && <> {t('për çdo anë')}</>}</dd></div>
            {mainMuscles(exercise.id) && <div><dt>{t('Muskujt')}</dt><dd>{mainMuscles(exercise.id)}</dd></div>}
            {last && <div><dt>{t('Herën e kaluar')}</dt><dd>{last.map((set, i) => <span key={i}>{setText(kind, set)}</span>)}</dd></div>}
          </dl>
          {change && suggested && <p><b>{t('Sot provo {suggested}\u00a0kg.', { suggested: formatNumber(suggested) })}</b> {(change.felt && feltReasons[change.change]) || (change.travelled && t('Mbi dy javë ke bërë vetëm stërvitje udhëtimi, prandaj nis më lehtë.')) || reasons[change.change]}</p>}
          {workout.intro.map((line) => <p key={line}>{line}</p>)}
          {/* Also here, because the rest clock takes the place of its button. */}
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
                  <button type="button" onClick={() => { replaceExercise(draftExercise(plan), { rest: null }); settle(); }}>
                    <b><ExerciseName id={plan.id} name={plan.name} /></b><small>{plan.target}{plan.perSide && <> {t('për çdo anë')}</>}</small>
                  </button>
                </li>
              );
            })}
          </ul>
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
