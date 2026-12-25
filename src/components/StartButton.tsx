import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { keepOpenWorkout, readOpenWorkout } from '../account/workouts';
import { workoutName } from '../data/plans';
import { lang, t } from '../i18n';
import { formatDate, todayIso } from '../lib/date';
import { newDraft, type ExercisePlan } from '../lib/training';
import type { WeekWorkout } from '../lib/week';

/** Starts a workout, or goes back to the one that is still open. */
export function StartButton({ workout, children }: { /** Other ways to train, under the button. */ children?: ReactNode; workout: Pick<WeekWorkout, 'name' | 'circuit' | 'intro'> & { plans: ExercisePlan[] } }) {
  const navigate = useNavigate();
  const userId = useAuth().user?.id;
  if (!userId) return null;
  const open = readOpenWorkout(userId);
  const start = () => {
    if (!open) {
      const draft = newDraft(workout, todayIso());
      keepOpenWorkout(userId, { draft, lang, intro: workout.intro, startedAt: Date.now(), current: 0, rest: null });
    }
    navigate('/stervitja');
  };
  return (
    <div className="start">
      <button type="button" className="button button--accent button--big" onClick={start}>{open ? t('Vazhdo stërvitjen e hapur') : t('Fillo stërvitjen')}</button>
      {open && <p className="muted">{t('{name}, {date}. Mbaroje para se të fillosh një tjetër.', { name: workoutName(open.draft.name), date: formatDate(open.draft.date) })}</p>}
      {children}
    </div>
  );
}
