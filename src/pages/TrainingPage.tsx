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
import { RestTimer } from '../components/RestTimer';
import { SetTable } from '../components/SetTable';
import { StopSigns } from '../components/StopSigns';
import type { ProgramExerciseId } from '../data/fitnessProgram';
import { FIGURE_HUE } from '../data/figures';
import { isTravel, workoutName } from '../data/plans';
import { doseOf } from '../data/splits';
import { sportLooks } from '../data/sportLooks';
import { stageOf, swapChoices } from '../lib/program';
import { weightChange, type WeightChange } from '../lib/progress';
import { comparable, travelling } from '../lib/travel';
import { formatNumber } from '../lib/text';
import { changedWeight } from '../lib/weights';
import { doneSets, draftExercise, lastTime, nextExercise, openSets, toSaved, type DraftExercise, type DraftSet, type Feeling, type SavedWorkout } from '../lib/training';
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
  const [asking, setAsking] = useState<'finish' | 'discard' | 'swap' | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { draft, current, rest } = workout;
  const { circuit, exercises } = draft;
  const exercise = exercises[current];
  const profile = account?.profile;

  const update = (change: Partial<OpenWorkout>) => setWorkout((before) => ({ ...before, ...change }));
  const closed = useRef(false);
  useEffect(() => { if (!closed.current) keepOpenWorkout(userId, workout); }, [userId, workout]);

  const replaceExercise = (next: DraftExercise, change: Partial<OpenWorkout> = {}) =>
    update({ draft: { ...draft, exercises: exercises.map((e, i) => (i === current ? next : e)) }, ...change });

  const goTo = (index: number) => {
    setAsking(null);
    update({ current: index });
    window.scrollTo({ top: 0, behavior: 'instant' });
    headingRef.current?.focus({ preventScroll: true });
  };

  const changeSets = (sets: DraftSet[]) => {
    const ticked = sets.filter((s) => s.done).length > doneSets(exercise);
    const left = openSets(draft) - (ticked ? 1 : 0);
    // Nothing to rest for after the last set.
    const next = ticked ? (left ? { endsAt: Date.now() + exercise.rest * 1000, seconds: exercise.rest } : null) : rest;
    replaceExercise({ ...exercise, sets }, { rest: next });
  };

  const travel = isTravel(draft.name);
  const training = { today: draft.date, workouts: history ?? [] };
  const results = comparable(training.workouts, draft.name, profile?.goal);
  const stage = profile ? stageOf(profile, account.health, training) : null;
  const change = exercise.range && exercise.kind === 'weight' ? weightChange({ ...training, workouts: results }, exercise.id, exercise.range, stage?.careful ?? true) : null;
  const beginner = !stage || stage.level === 'beginner';
  const suggested = change && changedWeight(exercise.id, change.kg, change.change, beginner);

  const swaps = profile && exercise.slot
    ? swapChoices({ id: exercise.id as ProgramExerciseId, slot: exercise.slot, sets: exercise.sets.length }, exercises.map((e) => e.id), travel ? travelling(profile, 20) : { ...profile, goal: doseOf(draft.name) ?? profile.goal }, account.health, training)
    : [];

  const next = nextExercise(draft, current);
  const anyDone = exercises.some((e) => doneSets(e) > 0);
  const missing = openSets(draft);

  const leave = (to: string, state?: object) => {
    closed.current = true;
    keepOpenWorkout(userId, null);
    navigate(to, { replace: true, state });
  };
  // Set before the question, so thinking about the answer doesn't make the workout longer.
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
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

  return (
    <section className="training gutter">
      <title>{`${workoutName(draft.name)}, Trupi365`}</title>
      <div className="training__top">
        <p className="muted">{workoutName(draft.name)}</p>
        <ol className="training__steps" aria-label={t('Ushtrimet')}>
          {exercises.map((e, i) => {
            const done = doneSets(e);
            const all = done === e.sets.length;
            return (
              <li key={e.id}>
                <button type="button" className={all ? 'is-done' : undefined} aria-current={i === current ? 'step' : undefined} aria-label={t('{n}. {name}, {done} nga {sets} seri', { n: i + 1, name: exerciseName(e.id, e.name), done, sets: e.sets.length })} onClick={() => goTo(i)}>
                  {all ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg> : i + 1}
                  <span style={{ width: `${(done / e.sets.length) * 100}%` }} />
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="training__columns">
        <ExerciseFigure id={exercise.id} name={exerciseName(exercise.id, exercise.name)} sex={profile?.sex ?? 'f'} hue={profile?.sport ? sportLooks[profile.sport].hue : FIGURE_HUE} />

        <div className="training__work">
          <div className="training__name">
            <div>
              <h1 ref={headingRef} tabIndex={-1}><ExerciseName id={exercise.id} name={exercise.name} /></h1>
              <p className="muted">{exercise.sets.length} × {exercise.target}{exercise.perSide && <> {t('për çdo anë')}</>}. {t('Punojnë: {muscles}', { muscles: mainMuscles(exercise.id) })}</p>
            </div>
            {swaps.length > 0 && <button type="button" className="button button--quiet" aria-expanded={asking === 'swap'} onClick={() => setAsking(asking === 'swap' ? null : 'swap')}>{t('Ndërro')}</button>}
          </div>

          {asking === 'swap' && (
            <div className="card swap" role="group" aria-label={t('Ndërro ushtrimin')}>
              <p>{t('Vetëm për sot.')}{doneSets(exercise) > 0 && <b> {t('Seritë që ke shënuar për këtë ushtrim fshihen.')}</b>}</p>
              <ul>
                {swaps.map((item) => {
                  const plan = programPlan(item);
                  return (
                    <li key={item.id}>
                      <button type="button" onClick={() => { replaceExercise(draftExercise(plan), { rest: null }); setAsking(null); headingRef.current?.focus({ preventScroll: true }); }}>
                        <b><ExerciseName id={plan.id} name={plan.name} /></b><small>{plan.target}{plan.perSide && <> {t('për çdo anë')}</>}</small>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {!anyDone && workout.intro.length > 0 && <p className="training__intro">{workout.intro.join(' ')}</p>}
          <div className="card">
            {change && suggested && <p><b>{t('Sot provo {suggested}\u00a0kg.', { suggested: formatNumber(suggested) })}</b> {(change.felt && feltReasons[change.change]) || (change.travelled && t('Mbi dy javë ke bërë vetëm stërvitje udhëtimi, prandaj nis më lehtë.')) || reasons[change.change]}</p>}
            <SetTable key={exercise.id} exercise={exercise} last={history ? lastTime(results, draft, exercise.id) : undefined} suggested={suggested ?? undefined} circuit={circuit} onChange={changeSets} />
            {!history && <p>{t('Rezultatet e kaluara nuk u hapën. Kontrollo internetin. Mund të vazhdosh dhe të shënosh.')}</p>}
          </div>

          {asking === 'finish' ? (
            <ConfirmBox label={t('Mbaro stërvitjen')} no={t('Vazhdo stërvitjen')} yes={finish.busy ? t('Po ruhet…') : t('Mbaro dhe ruaj')} busy={finish.busy} onNo={() => setAsking(null)} onYes={end}>
              <b>{missing === 1 ? t('Ke edhe 1 seri pa shënuar.') : t('Ke edhe {missing} seri pa shënuar.', { missing })}</b> {t('Ruhen vetëm seritë e shënuara.')}
            </ConfirmBox>
          ) : asking === 'discard' ? (
            <ConfirmBox label={t('Hidhe stërvitjen')} no={t('Jo, mbaje')} yes={t('Po, hidhe')} danger onNo={() => setAsking(null)} onYes={() => leave('/java-ime')}>
              <b>{t('Ta hedhim këtë stërvitje?')}</b> {anyDone ? t('Seritë e shënuara humbin.') : t('Nuk ke shënuar ende asnjë seri.')}
            </ConfirmBox>
          ) : (
            <div className="training__buttons">
              {next === null && anyDone ? (
                <button type="button" className="button button--accent button--big" disabled={finish.busy} onClick={askToFinish}>{finish.busy ? t('Po ruhet…') : t('Mbaro stërvitjen')}</button>
              ) : next !== null && (
                <>
                  <button type="button" className="button button--accent button--big" onClick={() => goTo(next)}>{t('Ushtrimi tjetër')}</button>
                  <p className="muted">{t('Pastaj: {name}', { name: exerciseName(exercises[next].id, exercises[next].name) })}</p>
                </>
              )}
              <div className="form__buttons">
                {next !== null && anyDone && <button type="button" className="button button--quiet" disabled={finish.busy} onClick={askToFinish}>{t('Mbaro tani')}</button>}
                <button type="button" className="button button--quiet" onClick={() => setAsking('discard')}>{t('Hidhe')}</button>
              </div>
            </div>
          )}
          <StopSigns />
          {problem}
        </div>
      </div>
      {rest && <RestTimer rest={rest} onChange={(r) => update({ rest: r })} />}
    </section>
  );
}
