import { useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { keepOpenWorkout, readOpenWorkout } from '../account/workouts';
import dumbbells from '../assets/sports/fitness-alone.webp';
import { FREE_NAME, workoutName } from '../data/plans';
import { readyMinutes } from '../data/readyWorkouts';
import { lang, t } from '../i18n';
import { formatDate, todayIso } from '../lib/date';
import { newDraft, type ExercisePlan } from '../lib/training';
import { readUnit } from '../lib/units';
import { withLightSet } from '../lib/warmUp';
import type { WeekWorkout } from '../lib/week';
import { Pic } from './Pic';

/** Opens the workout on this device, or the one that is still open. */
function useStart(userId: string | undefined) {
  const navigate = useNavigate();
  return ({ intro, time, ...workout }: Pick<WeekWorkout, 'name' | 'circuit' | 'intro' | 'timed' | 'time'> & { plans: ExercisePlan[] }) => {
    if (!userId) return;
    const { warmUp, coolDown } = time ?? readyMinutes;
    if (!readOpenWorkout(userId)) keepOpenWorkout(userId, { draft: withLightSet(newDraft(workout, todayIso())), unit: readUnit(), lang, intro, guide: { warmUp, coolDown }, startedAt: Date.now(), current: 0, rest: null });
    navigate('/stervitja');
  };
}

/** Starts a workout without exercises. The member adds them while training. */
export function FreeWorkoutPic() {
  const userId = useAuth().user?.id;
  const start = useStart(userId);
  const open = userId && readOpenWorkout(userId);
  return <Pic colors="week" image={dumbbells} size={200} label={open ? t('Ke një stërvitje të hapur') : t('Pa plan')} title={t(FREE_NAME)} waiting={Boolean(open)} onClick={() => start({ name: t(FREE_NAME), circuit: false, intro: [], plans: [] })} />;
}

/** Starts a workout, or goes back to the one that is still open. */
export function StartButton({ workout }: { workout: Pick<WeekWorkout, 'name' | 'circuit' | 'intro' | 'timed' | 'time'> & { plans: ExercisePlan[] } }) {
  const userId = useAuth().user?.id;
  const start = useStart(userId);
  if (!userId) return null;
  const open = readOpenWorkout(userId);
  return (
    <div className="start">
      <button type="button" className="button button--accent button--big" onClick={() => start(workout)}>{open ? t('Vazhdo stërvitjen e hapur') : t('Fillo stërvitjen')}</button>
      {open && <p className="muted">{t('{name}, {date}. Mbaroje para se të fillosh një tjetër.', { name: workoutName(open.draft.name), date: formatDate(open.draft.date) })}</p>}
    </div>
  );
}
