import { isLight } from '../data/activities';
import { musclesOf } from '../data/logging';
import type { Muscle } from '../data/muscles';
import { addDays, addMonths } from './date';
import { isPull, isPush, isUneven } from './pushPull';
import { hasRecords, recordsIn, totalKg, type ExerciseRecord } from './records';
import { weekStart } from './streak';
import type { SavedWorkout } from './training';

/** The page looks back this many weeks. */
const WEEKS = 26;

const between = (workouts: SavedWorkout[], from: string, to: string) => workouts.filter((w) => w.performed_on >= from && w.performed_on <= to);

/** Every set of a workout. Classes and other time without sets have none. */
export const setsIn = (workouts: Pick<SavedWorkout, 'exercises'>[]) =>
  workouts.flatMap((w) => w.exercises).reduce((sum, e) => sum + (hasRecords(e.kind) ? e.sets.length : 0), 0);

export interface WeekTotal {
  monday: string;
  kg: number;
  sets: number;
}

/** What was lifted in each week, from the first workout on. Weeks without a workout stay, as zero. */
export function weekTotals(workouts: SavedWorkout[], today: string): WeekTotal[] {
  const first = workouts.map((w) => w.performed_on).filter((d) => d <= today).sort()[0];
  if (!first) return [];
  return Array.from({ length: WEEKS }, (_, i) => addDays(weekStart(today), 7 * (i - WEEKS + 1)))
    .filter((monday) => monday >= weekStart(first))
    .map((monday) => {
      const own = between(workouts, monday, addDays(monday, 6));
      return { monday, kg: totalKg(own), sets: setsIn(own) };
    });
}

export interface TopExercise {
  id: string;
  name: string;
  /** Workouts with this exercise. */
  times: number;
  sets: number;
}

/** The exercises done in most workouts, then with most sets. */
export function topExercises(workouts: SavedWorkout[], count: number): TopExercise[] {
  const found = new Map<string, TopExercise>();
  for (const { exercises } of workouts) for (const { id, name, kind, sets } of exercises) {
    if (!hasRecords(kind)) continue;
    const before = found.get(id) ?? { id, name, times: 0, sets: 0 };
    found.set(id, { ...before, times: before.times + 1, sets: before.sets + sets.length });
  }
  return [...found.values()].sort((a, b) => b.times - a.times || b.sets - a.sets).slice(0, count);
}

export interface Month {
  workouts: SavedWorkout[];
  days: number;
  /** Only minutes that were written down. */
  minutes: number;
  kg: number;
  sets: number;
}

/** `first` is the first day of the month. */
export function monthOf(workouts: SavedWorkout[], first: string): Month {
  const own = between(workouts, first, addDays(addMonths(first, 1), -1));
  return { workouts: own, days: new Set(own.filter((w) => !isLight(w)).map((w) => w.performed_on)).size, minutes: own.reduce((sum, w) => sum + (w.minutes ?? 0), 0), kg: totalKg(own), sets: setsIn(own) };
}

/** The last record of each exercise in these workouts, newest first. `history` holds all workouts, newest first. */
export function recordsOf(workouts: SavedWorkout[], history: SavedWorkout[]): ExerciseRecord[] {
  const last = new Map<string, ExerciseRecord>();
  for (const workout of workouts) for (const record of recordsIn(workout, history)) if (!last.has(record.id)) last.set(record.id, record);
  return [...last.values()];
}

const upper: Muscle[] = ['chest', 'upper-back', 'deltoids', 'biceps', 'triceps', 'trapezius', 'forearm'];
const lower: Muscle[] = ['gluteal', 'quadriceps', 'hamstring', 'calves', 'adductors', 'tibialis'];

export interface Balance {
  push: number;
  pull: number;
  upper: number;
  lower: number;
  /** Too much pushing for the shoulders, by the trainer's rule for own programs. */
  uneven: boolean;
}

/** Sets by what the main muscles do. An exercise for the whole body counts as upper and lower. */
export function balanceOf(workouts: SavedWorkout[], weeks = 1): Balance {
  const sum = { push: 0, pull: 0, upper: 0, lower: 0 };
  for (const { id, kind, sets } of workouts.flatMap((w) => w.exercises)) {
    const main = hasRecords(kind) && musclesOf(id)?.main;
    if (!main) continue;
    if (isPush(id, main)) sum.push += sets.length;
    if (isPull(main)) sum.pull += sets.length;
    if (main.some((m) => upper.includes(m))) sum.upper += sets.length;
    if (main.some((m) => lower.includes(m))) sum.lower += sets.length;
  }
  const each = (n: number) => Math.round(n / weeks);
  return { push: each(sum.push), pull: each(sum.pull), upper: each(sum.upper), lower: each(sum.lower), uneven: isUneven(sum.push / weeks, sum.pull / weeks) };
}

export type Period = 'now' | 'last' | 'month';

/** The workouts of this week, last week or the four weeks before this one, and how many weeks they are. Weeks before the first workout don't count. */
export function periodOf(workouts: SavedWorkout[], period: Period, today: string): { workouts: SavedWorkout[]; weeks: number } {
  const monday = weekStart(today);
  if (period === 'now') return { workouts: between(workouts, monday, today), weeks: 1 };
  if (period === 'last') return { workouts: between(workouts, addDays(monday, -7), addDays(monday, -1)), weeks: 1 };
  const own = between(workouts, addDays(monday, -28), addDays(monday, -1));
  const first = workouts.map((w) => w.performed_on).sort()[0];
  const weeks = [1, 2, 3, 4].filter((n) => first && weekStart(first) <= addDays(monday, -7 * n)).length;
  return { workouts: own, weeks: Math.max(1, weeks) };
}
