import { aerobicsMuscles, floorExercises } from '../data/aerobicsProgram';
import { moves, rows, type Move } from '../data/hiitProgram';
import { musclesOf } from '../data/logging';
import { trackedMuscles, type Muscle, type MuscleLevels, type TrackedMuscle } from '../data/muscles';
import { isExtra } from '../data/plans';
import { weekdayOf } from './date';
import { trainedDays, weekStart } from './streak';
import type { LoggedExercise, SavedWorkout } from './training';
import type { WorkoutSets } from './volume';
import type { WeekWorkout } from './week';

const tracked = Object.keys(trackedMuscles) as TrackedMuscle[];

/** For classes from before their exercises were saved, and for those without them: one move of every row of a round, or the whole floor part. */
const usualMoves: Record<string, readonly string[]> = {
  hiit: rows.map(([first]) => first),
  'hiit-floor': floorExercises,
  'aerobics-floor': floorExercises,
};

/** The muscles that a saved exercise worked. Classes and cardio have no sets, so they count as 0 sets, like swimming. */
export function workedSets({ id, kind, sets, moves: done }: LoggedExercise): WorkoutSets[] {
  if (id === 'aerobics') return [{ sets: 0, ...aerobicsMuscles }];
  const ids = kind === 'clock' ? done ?? usualMoves[id] ?? [id] : [id];
  return ids.flatMap((move) => {
    const muscles = (moves as Record<string, Move>)[move] ?? musclesOf(move);
    return muscles ? [{ sets: kind === 'clock' || kind === 'distance' ? 0 : sets.length, main: muscles.main, helping: muscles.helping }] : [];
  });
}

/** The workouts of the week that `today` is in, up to today. */
export const savedThisWeek = (workouts: SavedWorkout[], today: string) =>
  workouts.filter((w) => w.performed_on >= weekStart(today) && w.performed_on <= today);

/** The counted muscles that have a color on the body. */
export const litMuscles = (levels: MuscleLevels): TrackedMuscle[] => tracked.filter((m) => (levels[m] ?? 0) > 0);

/** Walking days are not written down, so nobody has to do them for a full week. */
const isWritten = (workout: WeekWorkout | undefined) => !!workout?.exercises.length;

/** The same rule as in the calendar: as many days with a workout as planned. Ready workouts come on top and don't count. */
export function isWeekComplete(planned: WeekWorkout[], saved: SavedWorkout[], today: string): boolean {
  const needed = planned.filter(isWritten).length;
  return needed > 0 && trainedDays(savedThisWeek(saved, today).filter((w) => !isExtra(w.name)).map((w) => w.performed_on), weekStart(today)) >= needed;
}

export interface NextWorkout {
  /** 0 is Monday. */
  day: number;
  workout: WeekWorkout;
  /** Its muscles that are still dark this week. */
  lights: TrackedMuscle[];
  /** Its main muscles, for when all of them already have a color. */
  main: TrackedMuscle[];
}

/** The next planned workout this week or, when no day is left, the first one of next week. That one starts with a dark body. */
export function nextWorkout(days: number[], planned: WeekWorkout[], saved: SavedWorkout[], today: string, lit: TrackedMuscle[]): NextWorkout | null {
  const weekday = weekdayOf(today);
  const doneToday = saved.some((w) => w.performed_on === today);
  const left = days.map((day, i) => ({ day, workout: planned[i] })).filter(({ workout }) => isWritten(workout));
  const thisWeek = left.find(({ day }) => day > weekday || (day === weekday && !doneToday));
  const next = thisWeek ?? left[0];
  if (!next) return null;
  const used = (parts: (e: WorkoutSets) => Muscle[]) => {
    const all = new Set(next.workout.exercises.flatMap(parts));
    return tracked.filter((m) => all.has(m));
  };
  const already = new Set(thisWeek ? lit : []);
  return { ...next, lights: used((e) => [...e.main, ...e.helping]).filter((m) => !already.has(m)), main: used((e) => e.main) };
}
