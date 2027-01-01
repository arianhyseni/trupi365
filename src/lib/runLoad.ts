import type { Level } from '../account/options';
import { RUN_PLAN } from '../data/activities';
import { addDays } from './date';
import type { Training } from './progress';
import type { SavedWorkout } from './training';

// How much running is too much. The longest run is from a study of 5,205 runners (doi.org/10.1136/bjsports-2024-109380).
// The days a week are our own careful choice, because studies do not agree on a number. The trainer still has to check them.

/** The most days with a run in any seven, and how many of them may follow each other. */
export const runLimits: Record<Level, { week: number; row: number }> = {
  beginner: { week: 3, row: 1 },
  middle: { week: 4, row: 2 },
  advanced: { week: 5, row: 3 },
};
const DAYS_OF_WEEK = 7;
/** A run may be this much longer than the longest one of the last 30 days. */
export const LONGER_SHARE = 1.1;
const LONGEST_DAYS = 30;
/** A shorter run is never too long. */
const SHORT_SECONDS = 20 * 60;
/** After this many days, a run that was too long is behind the member. */
const FRESH_DAYS = 3;

const runIn = (workout: SavedWorkout) => workout.exercises.find((e) => e.id === RUN_PLAN || e.id === 'activity-run');
export const isRun = (workout: SavedWorkout) => runIn(workout) !== undefined;

/** The days with a run before or on this one, newest first. */
const runDays = (workouts: SavedWorkout[], until: string) => [...new Set(workouts.filter((w) => w.performed_on <= until && isRun(w)).map((w) => w.performed_on))].sort().reverse();

export interface RunLoad {
  /** There is a run on this day already. */
  today: boolean;
  /** Days with a run right before this one. */
  row: number;
  /** Days with a run in the six days before this one. */
  week: number;
}

export function runLoad(workouts: SavedWorkout[], date: string): RunLoad {
  const days = runDays(workouts, date);
  let row = 0;
  while (days.includes(addDays(date, -row - 1))) row++;
  return { today: days[0] === date, row, week: days.filter((day) => day < date && day > addDays(date, -DAYS_OF_WEEK)).length };
}

/** Why one more run on this day is too much. Null when it is not. */
export function tooMuch(load: RunLoad, level: Level): 'today' | 'row' | 'week' | null {
  const { week, row } = runLimits[level];
  return load.today ? 'today' : load.row >= row ? 'row' : load.week >= week ? 'week' : null;
}

/** The first day from today on which one more run is not too much, as yyyy-mm-dd. */
export function nextRunDay({ today, workouts }: Training, level: Level): string {
  let day = today;
  while (tooMuch(runLoad(workouts, day), level)) day = addDays(day, 1);
  return day;
}

/** How far or how long a run was. */
type Length = { seconds: number; meters?: number };
const lengthOf = (workout: SavedWorkout): Length => {
  const { seconds = 0, meters } = runIn(workout)?.sets[0] ?? {};
  return { seconds, meters };
};

/** Whether a run is much longer than all those of the 30 days before it. Kilometers count when both are known, otherwise the time. */
export function isTooLong(run: Length, date: string, workouts: SavedWorkout[]): boolean {
  if (run.seconds <= SHORT_SECONDS) return false;
  const before = workouts.filter((w) => isRun(w) && w.performed_on < date && w.performed_on >= addDays(date, -LONGEST_DAYS)).map(lengthOf);
  if (!before.length) return false;
  if (run.meters && before.every((b) => b.meters)) return run.meters > LONGER_SHARE * Math.max(...before.map((b) => b.meters!));
  return run.seconds > LONGER_SHARE * Math.max(...before.map((b) => b.seconds));
}

/** Whether the newest run, a few days ago at most, was too long. Those of the program grow as they should. */
export function lastWasTooLong({ today, workouts }: Training): boolean {
  const last = workouts.find((w) => w.performed_on <= today && isRun(w));
  return last !== undefined && last.performed_on >= addDays(today, -FRESH_DAYS) && runIn(last)!.id !== RUN_PLAN && isTooLong(lengthOf(last), last.performed_on, workouts);
}
