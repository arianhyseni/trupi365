import { useId, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { useWatchWorkout } from '../account/watch';
import { saveDiary, useWorkouts } from '../account/workouts';
import type { Account } from '../account/data';
import type { Diary } from '../account/unsent';
import calendar from '../assets/objects/calendar.webp';
import medal from '../assets/objects/medal.webp';
import { BodyMap } from '../components/BodyMap';
import { Choice } from '../components/Choice';
import { ExerciseName } from '../components/ExerciseName';
import { ExerciseStill } from '../components/ExerciseStill';
import { FormError } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { Icon } from '../components/Icon';
import { Poster } from '../components/Poster';
import { WatchCard } from '../components/WatchCard';
import { NewRecords } from '../components/RecordNote';
import { activityOf } from '../data/activities';
import { workoutName } from '../data/plans';
import { formatDate } from '../lib/date';
import { hasRecords, totalKg } from '../lib/records';
import { distanceText, setText, type SavedWorkout } from '../lib/training';
import { readUnit, totalNumber, useUnit } from '../lib/units';
import { speedOf } from '../lib/watch';
import { formatNumber } from '../lib/text';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { muscleLevels } from '../lib/volume';
import { workedSets } from '../lib/weekDone';
import { useSavedToast } from '../lib/useSavedToast';
import { t } from '../i18n';

/** Sets in one workout that give a muscle its full color. */
const FULL_WORKOUT = 6;
/** The same limit as in the database. */
const LONGEST_DIARY = 1000;

/** What a workout was: right after it, and later from the calendar. */
export function SummaryPage() {
  const { id } = useParams();
  const { state } = useLocation() as { state: { saved?: true; /** It was there before. */ changed?: boolean } | null };
  const { account } = useAccount();
  const { workouts, error } = useWorkouts();
  useSportColor(account?.profile?.sport);
  useRoom('calendar');
  // The weights change with the unit.
  useUnit();
  const workout = workouts?.find((w) => w.id === id);
  useSavedToast(state?.saved && !state.changed ? workout : undefined, workouts, account);
  if (error) return <LoadProblem title={t('Përmbledhja')} message={error} />;
  if (!workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (!workout) return <Navigate to="/kalendari" replace />;
  return <Summary key={workout.id} workout={workout} history={workouts} account={account} justSaved={state?.saved ?? false} />;
}

function Summary({ workout, history, account, justSaved }: { workout: SavedWorkout; history: SavedWorkout[]; account: Account | null; justSaved: boolean }) {
  const sex = account?.profile?.sex ?? 'f';
  const { watch, error: watchError } = useWatchWorkout(workout.id);
  const { exercises, minutes } = workout;
  const name = workoutName(workout.name);
  const counted = exercises.filter((e) => e.kind !== 'clock');
  const sets = counted.reduce((sum, e) => sum + e.sets.length, 0);
  const kg = totalKg([workout]);
  // The watch is more exact than what was typed, and its speed comes from the same distance.
  const typed = exercises.flatMap((e) => (e.kind === 'clock' ? e.sets : [])).reduce((sum, s) => sum + (s.meters ?? 0), 0);
  const isMoving = !!activityOf(exercises[0]?.id ?? '')?.distance;
  const meters = (isMoving && watch?.meters) || typed;
  const speed = isMoving && watch ? speedOf(watch) : null;
  const levels = muscleLevels(exercises.flatMap(workedSets), FULL_WORKOUT);
  const numbers: [value: string, name: string][] = [
    ...(minutes ? [[String(minutes), t('minuta')] as [string, string]] : []),
    ...(sets ? [[String(sets), t('seri')] as [string, string]] : []),
    ...(kg ? [[totalNumber(kg), t('{unit} gjithsej', { unit: readUnit() })] as [string, string]] : []),
    ...(meters ? [[distanceText(meters).replace(/\u00a0km$/, ''), 'km'] as [string, string]] : []),
    ...(speed ? [[formatNumber(speed), t('km/orë')] as [string, string]] : []),
  ];
  return (
    <section className="summary">
      <title>{`${name}, Trupi365`}</title>
      <Poster title={justSaved ? t('Bravo, u ruajt!') : name} image={justSaved ? medal : calendar} className="summary__poster" size={[190, 380]} out={[62, 0]}>
        <p>{justSaved && `${name}, `}{formatDate(workout.performed_on)}</p>
        <ul className="summary__numbers">{numbers.map(([value, unit]) => <li key={unit}><b>{value}</b><span>{unit}</span></li>)}</ul>
      </Poster>
      <div className="summary__parts">
        <div>
          {watch && <WatchCard watch={watch} account={account} />}
          <FormError message={watchError} />
          <NewRecords workout={workout} history={history} />
          <DiaryForm workout={workout} />
        </div>
        <div>
          {Object.keys(levels).length > 0 && <div className="card body-pair summary__bodies">
            <BodyMap sex={sex} side="front" levels={levels} />
            <BodyMap sex={sex} side="back" levels={levels} />
          </div>}
          <ul className="day-list exercise-rows summary__exercises">
            {exercises.map((e) => {
              const row = <><ExerciseStill id={activityOf(e.id)?.like ?? e.id} /><span><ExerciseName id={e.id} name={e.name} />{e.note && <small>{e.note}</small>}</span></>;
              return (
                <li key={e.id}>
                  {hasRecords(e.kind) ? <Link to={`/progresi/ushtrimi/${e.id}`}>{row}</Link> : <div className="summary__row">{row}</div>}
                  <span className="exercise-rows__dose">{e.sets.map((set, i) => <b key={i}>{setText(e.kind, set)}</b>)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="form__buttons summary__ways">
        <Link className="button button--quiet" to={`/kalendari/${workout.id}`}><Icon name="edit" />{t('Ndrysho')}</Link>
        <Link className="button button--quiet" to="/kalendari" state={{ month: workout.performed_on }}><Icon name="calendar" />{t('Kalendari')}</Link>
      </div>
    </section>
  );
}

const five = (first: string, last: string) => [1, 2, 3, 4, 5].map((value) => ({ value, label: value === 1 ? `1 ${first}` : value === 5 ? `5 ${last}` : String(value) }));
const tiredness = five(t('aspak'), t('shumë'));
const recovery = five(t('pak'), t('plot'));

/** A few words and two numbers about the workout. All of it can stay empty. */
function DiaryForm({ workout }: { workout: SavedWorkout }) {
  const id = useId();
  const [kept, setKept] = useState<Diary>({ note: workout.note ?? null, tiredness: workout.tiredness ?? null, recovery: workout.recovery ?? null });
  const [diary, setDiary] = useState(kept);
  const [saved, setSaved] = useState(false);
  const change = (part: Partial<Diary>) => { setDiary((now) => ({ ...now, ...part })); setSaved(false); };
  // Pressing the chosen number again takes the answer back.
  const answer = (part: 'tiredness' | 'recovery') => (value: number) => change({ [part]: diary[part] === value ? null : value });
  const { busy, error, submit } = useSubmit(async () => {
    const next = { ...diary, note: diary.note?.trim() || null };
    await saveDiary(workout.id, next);
    setKept(next);
    setDiary(next);
    setSaved(true);
  });
  const changed = (['note', 'tiredness', 'recovery'] as const).some((part) => (diary[part] || null) !== kept[part]);
  return (
    <form className="card diary" onSubmit={(event: FormEvent) => { event.preventDefault(); void submit(); }}>
      <h2>{t('Shënimet e mia')}</h2>
      <Choice label={t('Energjia para stërvitjes')} options={recovery} value={diary.recovery} onChange={answer('recovery')} />
      <Choice label={t('Lodhja pas stërvitjes')} options={tiredness} value={diary.tiredness} onChange={answer('tiredness')} />
      <div className="field">
        <label htmlFor={id}>{t('Me fjalët e tua')}</label>
        <textarea id={id} rows={3} maxLength={LONGEST_DIARY} value={diary.note ?? ''} onChange={(e) => change({ note: e.target.value })} />
      </div>
      <button className="button button--accent" disabled={busy || !changed}>{busy ? t('Po ruhet…') : t('Ruaj shënimet')}</button>
      <p className="muted" role="status">{saved && t('U ruajtën. I sheh vetëm ti.')}</p>
      <FormError message={error} />
    </form>
  );
}
