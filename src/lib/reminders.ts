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

/** What the reminders follow. */
export interface Training {
  /** The weekdays with a workout. 0 is Monday. */
  days: number[];
  /** The dates that already have one. */
  trained: string[];
  /** The week that "Java ime" showed last, by its Monday, and the dates still open in it. A missed workout moves, so they can differ from the usual days. */
  week?: string;
  left?: string[];
  /** The time of the reminders that are planned now. Empty when there are none. */
  time?: string;
}

/** Kept, because the time is chosen on a page that does not know the week. */
export function keepTraining(training: Training) {
  try { localStorage.setItem(planKey, JSON.stringify(training)); } catch { /* The next visit to the week tries again. */ }
}

export function readTraining(): Training | null {
  try { return JSON.parse(localStorage.getItem(planKey) ?? 'null'); } catch { return null; }
}

/** Reminders are planned this far ahead, and again whenever the week opens. Someone who stays away longer is left in peace. */
const DAYS_AHEAD = 28;

/** The days to remind of, as yyyy-mm-dd: the same ones that "Java ime" shows, without a workout yet, and none in a week that is already complete. */
export function reminderDays({ days, trained, week, left }: Training, time: string, now: Date): string[] {
  const today = todayIso(now);
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const isPlanned = (day: string) => {
    const monday = weekStart(day);
    if (left && monday === week) return left.includes(day);
    return days.includes(weekdayOf(day)) && trainedDays(trained, monday) < days.length;
  };
  return Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i)).filter((day) => isPlanned(day) && !trained.includes(day) && (day !== today || clock < time));
}

/** After this many days without a workout comes one friendly word each, and nothing more about the break. */
const AWAY_DAYS = [7, 14] as const;

/** The days of those two words, as yyyy-mm-dd. */
export function awayDays({ trained }: Pick<Training, 'trained'>, time: string, now: Date): { day: string; away: (typeof AWAY_DAYS)[number] }[] {
  const last = [...trained].sort().at(-1);
  if (!last) return [];
  const today = todayIso(now);
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return AWAY_DAYS.map((away) => ({ day: addDays(last, away), away })).filter(({ day }) => day > today || (day === today && clock < time));
}

/** The next day with a reminder at this time, or null while the week is not known yet or nothing is left to remind of. */
export const nextReminder = (training: Training | null, time: string, now: Date): string | null => (training && reminderDays(training, time, now)[0]) ?? null;
