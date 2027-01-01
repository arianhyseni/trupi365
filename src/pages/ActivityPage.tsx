import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { readConnection } from '../account/watch';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { deleteWithUndo, saveWorkout, useWorkouts } from '../account/workouts';
import { ConfirmBox } from '../components/ConfirmBox';
import { DateField } from '../components/DateField';
import { ExerciseStill } from '../components/ExerciseStill';
import { Icon } from '../components/Icon';
import { FormError, FormPage } from '../components/FormParts';
import { Rich } from '../components/Rich';
import { Tape } from '../components/Tape';
import { FARTHEST_ACTIVITY, LONGEST_ACTIVITY, activities, activityOf, type Activity } from '../data/activities';
import { pages } from '../data/pages';
import { nameToSave, workoutName } from '../data/plans';
import { runCaution, runLevel } from '../lib/cautions';
import { inApp } from '../lib/app';
import { todayIso } from '../lib/date';
import { isTooLong } from '../lib/runLoad';
import type { TapeScale } from '../lib/tape';
import { formatNumber } from '../lib/text';
import type { SavedWorkout } from '../lib/training';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { toast } from '../lib/toast';
import { t } from '../i18n';

const FIRST_DAY = '2000-01-01';
const MINUTES: TapeScale = { step: 5, min: 5, max: LONGEST_ACTIVITY, long: 6, start: 30 };
const KM: TapeScale = { step: 0.5, min: 0.5, max: FARTHEST_ACTIVITY / 1000, long: 4, start: 3 };

/** The number someone typed, up to a limit, or null. */
function read(text: string, most: number, decimals: boolean): number | null {
  if (!(decimals ? /^\d{1,3}([.,]\d{1,2})?$/ : /^\d{1,3}$/).test(text.trim())) return null;
  const value = Number(text.replace(',', '.'));
  return value > 0 && value <= most ? value : null;
}

/** A walk, a run or anything else that is not a workout with sets. */
export function ActivityPage() {
  const { account } = useAccount();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [picked, setPicked] = useState<Activity | null>(() => activities.find((a) => !a.guided && a.id === params.get('lloji')) ?? null);
  useSportColor(account?.profile?.sport);
  useRoom('calendar');
  const asked = params.get('data') ?? '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked <= todayIso() ? asked : todayIso();
  if (picked) return <ActivityForm key={picked.id} activity={picked} date={date} onBack={() => setPicked(null)} />;
  return (
    <FormPage title={t('Shto aktivitet')} back={pages.calendar}>
      {inApp && user && !readConnection(user.id) && (
        <div className="reminder-offer">
          <Icon name="watch" />
          <p><b>{t('Ke orë sportive?')}</b> {t('Lidhe, dhe ecjet e tua vijnë vetë.')}</p>
          <div className="form__buttons"><Link className="button button--white button--small" to="/profili#ora">{t('Lidhe orën')}</Link></div>
        </div>
      )}
      <ul className="activities">
        {activities.filter((a) => !a.guided).map((a) => <li key={a.id}><button type="button" onClick={() => setPicked(a)}><ExerciseStill id={a.like} /><b>{workoutName(a.name)}</b></button></li>)}
      </ul>
    </FormPage>
  );
}

/** Opens a saved activity again. */
export function EditActivity({ saved }: { saved: SavedWorkout }) {
  const activity = activityOf(saved.exercises[0]?.id ?? '');
  return activity ? <ActivityForm activity={activity} date={saved.performed_on} saved={saved} /> : <Navigate to="/kalendari" replace />;
}

/** Says when this run, or the days with a run around it, are too much. The member can save it all the same. */
function RunNote({ date, id, seconds, meters }: { date: string; id: string; seconds: number; meters?: number }) {
  const { account } = useAccount();
  const { workouts } = useWorkouts();
  if (!account?.profile || !workouts) return null;
  const others = workouts.filter((w) => w.id !== id);
  const training = { today: todayIso(), workouts: others };
  const often = runCaution(training, runLevel(account.profile, account.health, training), date);
  const long = isTooLong({ seconds, meters }, date, others);
  if (!often && !long) return null;
  return (
    <div className="cautions" role="status">
      {long && <p><Rich text="<b>Ky vrapim është shumë më i gjatë se ata të 30 ditëve të fundit.</b> Herën tjetër shto më së shumti 10%." /></p>}
      {often && <p>{often.text}</p>}
    </div>
  );
}

function ActivityForm({ activity, date: first, saved, onBack }: { activity: Activity; date: string; saved?: SavedWorkout; onBack?: () => void }) {
  const navigate = useNavigate();
  const [id] = useState(() => saved?.id ?? crypto.randomUUID());
  const before = saved?.exercises[0].sets[0];
  const step = saved?.exercises[0].step;
  const [date, setDate] = useState<string | null>(first);
  const [minutes, setMinutes] = useState(saved ? String(Math.round((before?.seconds ?? 0) / 60)) : '');
  const [km, setKm] = useState(before?.meters ? formatNumber(before.meters / 1000) : '');
  const [wrong, setWrong] = useState<'minutes' | 'km' | null>(null);
  const [deleting, setDeleting] = useState(false);
  const name = workoutName(activity.name);
  const [time, far] = [read(minutes, LONGEST_ACTIVITY, false), read(km, FARTHEST_ACTIVITY / 1000, true)];

  const save = useSubmit(async () => {
    if (!date || time === null) return;
    const set = { seconds: time * 60, ...(far !== null && { meters: Math.round(far * 1000) }) };
    await saveWorkout({ id, name: nameToSave(name), performed_on: date, minutes: time, exercises: [{ id: activity.id, name, kind: 'clock', perSide: false, ...(step && { step }), sets: [set] }] });
    navigate('/kalendari', { state: { month: date } });
    toast({ look: 'saved', title: t('U ruajt'), text: name });
  });
  const remove = useSubmit(async () => {
    if (!saved) return;
    await deleteWithUndo(saved);
    navigate('/kalendari', { replace: true, state: { month: first } });
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const missing = time === null ? 'minutes' : km.trim() && far === null ? 'km' : null;
    setWrong(missing);
    if (!missing) save.submit();
  };

  return (
    <FormPage title={name} back={pages.calendar}>
      <form className="form activity" onSubmit={submit}>
        <div className="weigh"><Tape scale={MINUTES} text={minutes} value={time} unit={t('min')} label={t('Minuta')} format={String} inputMode="numeric" wrong={wrong === 'minutes'} onChange={(text) => { setMinutes(text); setWrong(null); }} /></div>
        {activity.distance && (
          <div className="weigh"><Tape scale={KM} text={km} value={far} unit="km" label={t('Kilometra, nëse i di')} format={formatNumber} inputMode="decimal" wrong={wrong === 'km'} onChange={(text) => { setKm(text); setWrong(null); }} /></div>
        )}
        {activity.id === 'activity-run' && date && <RunNote date={date} id={id} seconds={(time ?? 0) * 60} meters={far === null ? undefined : far * 1000} />}
        <DateField label={t('Data')} min={FIRST_DAY} max={todayIso()} required value={date} onChange={setDate} />
        <button className="button button--accent button--big" disabled={save.busy}>{save.busy ? t('Po ruhet…') : t('Ruaj')}</button>
        <FormError message={wrong ? (wrong === 'km' ? t('Shkruaji kilometrat, p.sh. 5,2, ose lëri bosh.') : t('Rrëshqit te minutat e tua.')) : save.error} />
      </form>
      {onBack && <button type="button" className="button button--quiet" onClick={onBack}>{t('Zgjidh tjetër')}</button>}
      {saved && (deleting ? (
        <ConfirmBox label={t('Fshi aktivitetin')} no={t('Jo, mbaje')} yes={remove.busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={remove.busy} onNo={() => setDeleting(false)} onYes={() => remove.submit()}>
          <Rich text="<b>Ta fshijmë këtë aktivitet?</b> Pastaj ke pak sekonda për ta kthyer." />
        </ConfirmBox>
      ) : (
        <button type="button" className="button button--quiet" onClick={() => setDeleting(true)}>{t('Fshi aktivitetin')}</button>
      ))}
      <FormError message={remove.error} />
    </FormPage>
  );
}
