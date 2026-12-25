import type { Range } from '../data/fitnessProgram';
import { isExtra } from '../data/plans';
import { addDays, partsOf } from './date';
import type { LoggedSet, SavedWorkout } from './training';

/** What the program needs to know about the member's training so far. */
export interface Training {
  /** yyyy-mm-dd */
  today: string;
  /** Newest first. */
  workouts: SavedWorkout[];
}

/** Members who start gently do so for this many weeks. */
export const EASY_WEEKS = 4;
/** An easier week follows this many normal ones. */
const HARD_WEEKS = 4;
/** Some exercises change after this many weeks. */
const BLOCK_WEEKS = 8;
/** This many days without a workout count as a break. */
const BREAK_DAYS = 14;

const dayNumber = (iso: string) => {
  const { year, month, day } = partsOf(iso);
  return Date.UTC(year, month, day) / 86_400_000;
};
const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);

/** Days with a workout up to today, oldest first. */
const daysTrained = ({ today, workouts }: Training) => workouts.map((w) => w.performed_on).filter((d) => d <= today).sort();

/** The same without ready workouts, which are not part of the program. */
const daysOfProgram = ({ today, workouts }: Training) => daysTrained({ today, workouts: workouts.filter((w) => !isExtra(w.name)) });

const weekSince = (start: string | undefined, today: string) => (start ? Math.floor(daysBetween(start, today) / 7) + 1 : 1);

/** The week of the program, from 1. It starts with the first workout on or after `from`, not with the answers. */
export function programWeekNumber(training: Training, from: string): number {
  // The database keeps the date in UTC, which can be a day ahead of the member.
  const first = addDays(from, -1);
  return weekSince(daysOfProgram(training).find((d) => d >= first), training.today);
}

/** Every fifth week in a row is an easier one. A break starts the count again. */
export function isEasierWeek(training: Training): boolean {
  const days = [...daysOfProgram(training), training.today];
  let start = days[0];
  days.forEach((day, i) => { if (i > 0 && daysBetween(days[i - 1], day) >= BREAK_DAYS) start = day; });
  return weekSince(start, training.today) % (HARD_WEEKS + 1) === 0;
}

/** Which round of exercises the member is in, from 0. */
export const blockOf = (week: number) => Math.floor((week - 1) / BLOCK_WEEKS);

/** Results of the last workouts with an exercise, newest first. */
function lastResults({ today, workouts }: Training, id: string, count: number) {
  return workouts.filter((w) => w.performed_on <= today)
    .flatMap((w) => w.exercises.filter((e) => e.id === id).map((e) => ({ day: w.performed_on, sets: e.sets })))
    .slice(0, count);
}

const reps = (set: LoggedSet) => set.reps ?? 0;
const allReach = (sets: LoggedSet[], high: number) => sets.length >= 2 && sets.every((s) => reps(s) >= high);
const someMiss = (sets: LoggedSet[], low: number) => sets.some((s) => reps(s) < low);

/** Own-weight exercises: true after two workouts in a row with the highest number in every set. */
export function isMastered(training: Training, id: string, [, high]: Range): boolean {
  const last = lastResults(training, id, 2);
  return last.length === 2 && last.every(({ sets }) => allReach(sets, high) && sets.every((s) => s.kg === undefined));
}

/** True after two workouts in a row below the lowest number. */
export function isTooHard(training: Training, id: string, [low]: Range): boolean {
  const last = lastResults(training, id, 2);
  return last.length === 2 && last.every(({ sets }) => someMiss(sets, low));
}

export type WeightChange = 'up' | 'down' | 'break';

/** Whether today's weight should differ from last time's `kg`. Null keeps it, or means there is none yet. */
export function weightChange(training: Training, id: string, [low, high]: Range): { kg: number; change: WeightChange } | null {
  const [last, before] = lastResults(training, id, 2);
  if (!last) return null;
  const weightOf = (sets: LoggedSet[]) => (sets.every((s) => s.kg !== undefined) ? Math.min(...sets.map((s) => s.kg!)) : null);
  const kg = weightOf(last.sets);
  if (kg === null) return null;

  const days = [...daysTrained(training).filter((d) => d >= last.day), training.today];
  if (days.some((day, i) => i > 0 && daysBetween(days[i - 1], day) >= BREAK_DAYS)) return { kg, change: 'break' };

  if (!before || weightOf(before.sets) !== kg) return null;
  if (allReach(last.sets, high) && allReach(before.sets, high)) return { kg, change: 'up' };
  if (someMiss(last.sets, low) && someMiss(before.sets, low)) return { kg, change: 'down' };
  return null;
}
