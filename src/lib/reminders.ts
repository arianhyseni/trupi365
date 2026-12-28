import { addDays, todayIso, weekdayOf } from './date';
import { trainedDays, weekStart } from './streak';

/** What the member chose on this phone: the time as hh:mm, "off", or null before they chose. */
export type ReminderChoice = string | null;

const key = (userId: string) => `trupi365:kujtesa:${userId}`;
const planKey = 'trupi365:kujtesa-ditet';

export const isTime = (choice: ReminderChoice): choice is string => /^([01]\d|2[0-3]):[0-5]\d$/.test(choice ?? '');

export function readReminder(userId: string): ReminderChoice {
  try { return localStorage.getItem(key(userId)); } catch { return null; }
}

export function keepReminder(userId: string, choice: string) {
  try { localStorage.setItem(key(userId), choice); } catch { /* The choice then lasts until the app closes. */ }
}

/** What the reminders follow: the weekdays with a workout, 0 is Monday, and the days that already have one. */
export interface Training { days: number[]; trained: string[] }

/** Kept, because the time is chosen on a page that does not know the week. */
export function keepTraining(training: Training) {
  try { localStorage.setItem(planKey, JSON.stringify(training)); } catch { /* The next visit to the week tries again. */ }
}

export function readTraining(): Training | null {
  try { return JSON.parse(localStorage.getItem(planKey) ?? 'null'); } catch { return null; }
}

/** Reminders are planned this far ahead, and again whenever the week opens. Someone who stays away longer is left in peace. */
const DAYS_AHEAD = 28;

/** The days to remind of, as yyyy-mm-dd: training days without a workout yet, and none in a week that is already complete. */
export function reminderDays({ days, trained }: Training, time: string, now: Date): string[] {
  const today = todayIso(now);
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i)).filter((day) =>
    days.includes(weekdayOf(day)) && !trained.includes(day) && (day !== today || clock < time) && trainedDays(trained, weekStart(day)) < days.length);
}
