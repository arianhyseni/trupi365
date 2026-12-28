import { aerobicsMuscles, floorExercises } from '../data/aerobicsProgram';
import { moves, rows, type Move } from '../data/hiitProgram';
import { musclesOf } from '../data/logging';
import { trackedMuscles, type Muscle, type MuscleLevels, type TrackedMuscle } from '../data/muscles';
import { isExtra, weekdays, workoutName } from '../data/plans';
import { weekdayOf } from './date';
import { trainedDays, weekStart } from './streak';
import type { LoggedExercise, SavedWorkout } from './training';
import type { WorkoutSets } from './volume';
import { isHiit, type WeekWorkout } from './week';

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

export interface PlannedWeek {
  /** The weekdays with a workout, in order. 0 is Monday. */
  days: number[];
  /** One workout for each of these days. */
  workouts: WeekWorkout[];
  /** The day of the next workout. Null when nothing is left to do from today on. */
  next: number | null;
  /** Every planned workout is done, or as many days as planned. */
  complete: boolean;
}

/**
 * The week as it really goes. A workout that is done stands on the day it was done, and the others follow in their order on the training days that are left.
 * So a missed workout comes first, and one done on another day is not offered again. `from` is the day the member joined.
 */
export function planWeek(days: number[], planned: WeekWorkout[], saved: SavedWorkout[], today: string, from?: string): PlannedWeek {
  const now = weekdayOf(today);
  /** Nobody missed a day before they joined. */
  const first = !from || from <= weekStart(today) ? 0 : Math.min(now, weekdayOf(from));
  const week = new Map<number, WeekWorkout>();
  const open = planned.filter(isWritten);
  const counted = savedThisWeek(saved, today).filter((w) => !isExtra(w.name)).sort((a, b) => a.performed_on.localeCompare(b.performed_on));
  const trained = new Set(counted.map((w) => weekdayOf(w.performed_on)));
  const isNamed = (name: string) => (w: WeekWorkout) => workoutName(w.name) === workoutName(name);

  for (const { name, performed_on, exercises } of counted) {
    const isClass = exercises.some((e) => e.id === 'hiit');
    let at = open.findIndex((w) => isNamed(name)(w) || (isClass && isHiit(w)));
    const again = at < 0 && planned.find(isNamed(name));
    // A workout with another name, such as the one for traveling, takes the place of the next one.
    if (at < 0 && !again) at = 0;
    const workout = again || open.splice(at, 1)[0];
    const day = weekdayOf(performed_on);
    if (workout && !week.has(day)) week.set(day, workout);
  }
  const complete = isWeekComplete(planned, saved, today) || (open.length === 0 && planned.some(isWritten));

  const training = days.filter((_, i) => isWritten(planned[i]));
  const walks = new Map(days.flatMap((day, i) => (isWritten(planned[i]) || trained.has(day) || day < first ? [] : [[day, planned[i]] as const])));
  const isFree = (day: number) => !trained.has(day) && !week.has(day);
  /** HIIT needs 48 hours of rest before the next one. */
  const mayHave = (workout: WeekWorkout, day: number) => !isHiit(workout) || ![day - 1, day + 1].some((d) => { const other = week.get(d); return other && isHiit(other); });
  const fromToday = weekdays.map((_, day) => day).filter((day) => day >= now);
  const ahead: number[] = [];
  for (const workout of complete ? [] : open) {
    const fits = (day: number) => isFree(day) && mayHave(workout, day);
    let day = training.find((d) => d >= now && fits(d));
    // No training day is left for it, so any day will do. Without one it stays on a day that was missed.
    if (day === undefined && !ahead.length) day = fromToday.find((d) => !walks.has(d) && fits(d));
    if (day !== undefined) ahead.push(day);
    day ??= training.find((d) => d >= first && d < now && isFree(d));
    if (day !== undefined) week.set(day, workout);
  }
  for (const [day, walk] of walks) if (!week.has(day)) week.set(day, walk);

  const order = [...week.keys()].sort((a, b) => a - b);
  return { days: order, workouts: order.map((day) => week.get(day)!), next: ahead.length ? Math.min(...ahead) : null, complete };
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

/** The next workout of this week or, when nothing is left of it, the first one of next week. That one starts with a dark body. */
export function nextWorkout(days: number[], planned: WeekWorkout[], saved: SavedWorkout[], today: string, lit: TrackedMuscle[], from?: string): NextWorkout | null {
  const week = planWeek(days, planned, saved, today, from);
  const first = planned.findIndex(isWritten);
  if (first < 0) return null;
  const next = week.next === null ? { day: days[first], workout: planned[first] } : { day: week.next, workout: week.workouts[week.days.indexOf(week.next)] };
  const used = (parts: (e: WorkoutSets) => Muscle[]) => {
    const all = new Set(next.workout.exercises.flatMap(parts));
    return tracked.filter((m) => all.has(m));
  };
  const already = new Set(week.next === null ? [] : lit);
  return { ...next, lights: used((e) => [...e.main, ...e.helping]).filter((m) => !already.has(m)), main: used((e) => e.main) };
}
