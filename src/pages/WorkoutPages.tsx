import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { deleteWithUndo, saveWorkout, useWorkouts } from '../account/workouts';
import { Choice } from '../components/Choice';
import { ConfirmBox } from '../components/ConfirmBox';
import { DateField } from '../components/DateField';
import { FormError, FormPage } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { padIcons } from '../components/Pad';
import { SetTable } from '../components/SetTable';
import { isCardio } from '../data/ownExtras';
import { isActivity } from '../data/activities';
import { pages } from '../data/pages';
import { workoutName } from '../data/plans';
import { todayIso } from '../lib/date';
import { doneSets, draftOf, lastLogged, newDraft, toSaved, type Draft, type DraftExercise, type SavedWorkout } from '../lib/training';
import { comparable } from '../lib/travel';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { ownWeekInUse } from '../lib/ownProgram';
import { withEdits } from '../lib/programEdits';
import { memberWorkouts, type WeekWorkout } from '../lib/week';
import { ExerciseStill } from '../components/ExerciseStill';
import { NoteSheet } from '../components/WorkoutTools';
import { ExerciseName } from '../components/ExerciseName';
import { t } from '../i18n';
import { Rich } from '../components/Rich';
import { EditActivity } from './ActivityPage';

const FIRST_DAY = '2000-01-01';

export function EditWorkoutPage() {
  const { id } = useParams();
  const { account } = useAccount();
  const { workouts, error } = useWorkouts();
  useSportColor(account?.profile?.sport);
  useRoom('calendar');
  if (error) return <LoadProblem title={t('Stërvitja')} message={error} />;
  if (!workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const workout = workouts.find((w) => w.id === id);
  if (!workout) return <Navigate to="/kalendari" replace />;
  if (isActivity(workout.name)) return <EditActivity key={workout.id} saved={workout} />;
  return <WorkoutForm key={workout.id} title={workoutName(workout.name)} start={draftOf(workout)} saved={workout} history={workouts} />;
}

export function AddWorkoutPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  const [picked, setPicked] = useState<number | null>(null);
  const [params] = useSearchParams();
  useSportColor(account?.profile?.sport);
  useRoom('calendar');
  const title = t('Shto stërvitje');
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={title} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (!account.profile) return <Navigate to="/fillimi" replace />;

  // Some weeks repeat a workout.
  const training = { today: todayIso(), workouts: history.workouts };
  const own = ownWeekInUse(account.own, account.profile, account.health, training);
  const workouts = (own?.workouts.length ? own.workouts : withEdits(memberWorkouts(account.profile, account.health, history.workouts), [account.profile, account.health, training])).filter((w, i, all) => all.findIndex((o) => o.name === w.name) === i);
  const asked = params.get('data') ?? '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked <= todayIso() ? asked : todayIso();
  const activity = <Link className="button button--quiet add-activity" to={`/kalendari/aktivitet?data=${date}`}><ExerciseStill id="treadmillWalk" />{t('Ecje, vrapim ose tjetër')}</Link>;
  if (!workouts.length) {
    return (
      <FormPage title={title}>
        <p className="lead">{t('Tani nuk ke program, prandaj nuk ka çfarë të shtosh. Arsyeja është te java jote.')}</p>
        <p><Link className="button button--quiet" to="/java-ime">{t('Hap javën time')}</Link></p>
        {activity}
      </FormPage>
    );
  }
  const choice = <Choice label={t('Cila stërvitje?')} options={workouts.map((w, value) => ({ value, label: w.name }))} value={picked} onChange={setPicked} />;
  if (picked === null) return <FormPage title={title} back={pages.calendar}><div className="form">{choice}{activity}</div></FormPage>;
  return <NewWorkout key={picked} title={title} workout={workouts[picked]} date={date} history={history.workouts}>{choice}</NewWorkout>;
}

function NewWorkout({ title, workout, date, history, children }: { title: string; workout: WeekWorkout; date: string; history: SavedWorkout[]; children: ReactNode }) {
  const [start] = useState(() => newDraft({ ...workout, plans: workout.exercises.map((e) => e.plan) }, date));
  return <WorkoutForm title={title} start={start} history={history}>{children}</WorkoutForm>;
}

interface FormProps {
  title: string;
  start: Draft;
  /** The workout being changed. Without it, this is a new one. */
  saved?: SavedWorkout;
  history: SavedWorkout[];
  children?: ReactNode;
}

/** All exercises of a workout on one page, without the rest timer. */
function WorkoutForm({ title, start, saved, history, children }: FormProps) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState(start);
  const [date, setDate] = useState<string | null>(start.date);
  const [deleting, setDeleting] = useState(false);
  const [empty, setEmpty] = useState(false);
  /** The exercise whose note is open. */
  const [noting, setNoting] = useState<number | null>(null);
  const last = (exerciseId: string) => lastLogged(comparable(history, draft.name), { id: draft.id, date: date ?? draft.date }, exerciseId);
  const change = (at: number, part: Partial<DraftExercise>) => setDraft({ ...draft, exercises: draft.exercises.map((e, n) => (n === at ? { ...e, ...part } : e)) });

  const save = useSubmit(async () => {
    if (!date) return;
    await saveWorkout(toSaved({ ...draft, date }, saved?.minutes ?? null));
    navigate(`/kalendari/${draft.id}/permbledhja`, { replace: true, state: { saved: true, changed: saved !== undefined } });
  });
  const remove = useSubmit(async () => {
    if (!saved) return;
    await deleteWithUndo(saved);
    navigate('/kalendari', { replace: true, state: { month: saved.performed_on } });
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const none = draft.exercises.every((e) => doneSets(e) === 0);
    setEmpty(none);
    if (!none) save.submit();
  };

  return (
    <FormPage title={title} back={pages.calendar}>
      <form className="form" onSubmit={submit}>
        {children}
        <DateField label={t('Data')} min={FIRST_DAY} max={todayIso()} required value={date} onChange={setDate} />
        <p className="muted">{t('Shëno me ✓ seritë që i ke bërë. Ruhen vetëm ato.')}</p>
        {draft.exercises.map((exercise, i) => (
          <section key={exercise.id} className="card logged">
            <h2><ExerciseName id={exercise.id} name={exercise.name} /></h2>
            <p className="muted">{[exercise.target && (isCardio(exercise.id) ? exercise.target : `${start.exercises[i].sets.length} × ${exercise.target}`), exercise.perSide && t('Për çdo anë')].filter(Boolean).join('. ')}</p>
            <SetTable
              exercise={exercise}
              last={last(exercise.id)?.sets}
              onChange={(sets) => change(i, { sets })}
            />
            <button type="button" className="logged__note" aria-haspopup="dialog" onClick={() => setNoting(i)}><svg viewBox="0 0 48 48" aria-hidden="true"><path d={padIcons.pen} /></svg><span>{exercise.note || t('Shto shënim')}</span></button>
          </section>
        ))}
        <button className="button button--accent button--big" disabled={save.busy}>{save.busy ? t('Po ruhet…') : t('Ruaje stërvitjen')}</button>
        <FormError message={empty ? t('Shëno së paku një seri.') : save.error} />
      </form>
      {noting !== null && <NoteSheet exercise={draft.exercises[noting]} before={last(draft.exercises[noting].id)?.note} onChange={(note) => change(noting, { note: note || undefined })} onClose={() => setNoting(null)} />}
      {saved && (deleting ? (
        <ConfirmBox label={t('Fshi stërvitjen')} no={t('Jo, mbaje')} yes={remove.busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={remove.busy} onNo={() => setDeleting(false)} onYes={() => remove.submit()}>
          <Rich text="<b>Ta fshijmë këtë stërvitje?</b> Pastaj ke pak sekonda për ta kthyer." />
        </ConfirmBox>
      ) : (
        <button type="button" className="button button--quiet" onClick={() => setDeleting(true)}>{t('Fshi stërvitjen')}</button>
      ))}
      <FormError message={remove.error} />
    </FormPage>
  );
}
