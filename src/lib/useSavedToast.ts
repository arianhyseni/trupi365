import { useEffect } from 'react';
import type { Account } from '../account/data';
import medal from '../assets/objects/medal.webp';
import { exerciseName } from '../components/ExerciseName';
import { recordText } from '../components/RecordNote';
import { isExtra, workoutName } from '../data/plans';
import { t } from '../i18n';
import { todayIso } from './date';
import { daysToTrain } from './ownProgram';
import { recordsIn } from './records';
import { trainedDays, weekStart } from './streak';
import { toast, type NewToast } from './toast';
import type { SavedWorkout } from './training';

/** What to say about a workout that was just saved: the full week, a record, or how far the week is. */
export function savedNews(workout: SavedWorkout, workouts: SavedWorkout[], planned: number, today: string): NewToast {
  const name = workoutName(workout.name);
  const monday = weekStart(today);
  const daysOf = (all: SavedWorkout[]) => trainedDays(all.filter((w) => !isExtra(w.name)).map((w) => w.performed_on), monday);
  const [days, before] = [daysOf(workouts), daysOf(workouts.filter((w) => w.id !== workout.id))];
  const counts = days > before;
  if (counts && planned > 0 && days === planned) return { look: 'win', image: medal, title: t('Java u mbyll'), text: t('{days} nga {planned} ditë. Bravo!', { days, planned }) };
  const [record] = recordsIn(workout, workouts);
  if (record) return { look: 'win', image: medal, title: t('Rekord i ri'), text: `${exerciseName(record.id, record.name)}: ${recordText(record)}` };
  if (counts && days < planned) return { look: 'progress', title: t('U ruajt'), text: t('Këtë javë: {days} nga {planned} ditë', { days, planned }), done: { days, of: planned } };
  return { look: 'saved', title: t('U ruajt'), text: name };
}

/** Each workout is told once while the site is open. */
const told = new Set<string>();

/** Tells the news of a workout that was just saved, once everything it needs is loaded. */
export function useSavedToast(workout: SavedWorkout | undefined, workouts: SavedWorkout[] | null, account: Account | null) {
  useEffect(() => {
    if (!workout || !workouts || !account || told.has(workout.id)) return;
    told.add(workout.id);
    const today = todayIso();
    const planned = account.profile ? daysToTrain(account.own, account.profile, account.health, { today, workouts }) : 0;
    toast(savedNews(workout, workouts, planned, today));
  }, [workout, workouts, account]);
}
