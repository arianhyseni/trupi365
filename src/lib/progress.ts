import type { Range } from '../data/fitnessProgram';
import { isActivity, isLight } from '../data/activities';
import { isExtra, isTravel } from '../data/plans';
import { addDays, partsOf } from './date';
import { isClass, type LoggedSet, type SavedWorkout } from './training';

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

/** Days without training, after which the member comes back more easily. */
const AWAY = { first: 7, week: BREAK_DAYS, weeks: 28 } as const;

export interface Break {
  /** The last day with a workout before it. */
  last: string;
  /** The first day with one after it, or today. */
  back: string;
  days: number;
}

/** Walks and yoga don't keep anyone trained, so weeks with nothing else are a break. */
const withoutLight = ({ today, workouts }: Training): Training => ({ today, workouts: workouts.filter((w) => !isLight(w)) });

/** Every break so far, oldest first, also one that goes on today. */
function breaksOf(training: Training): Break[] {
  const days = [...new Set([...daysTrained(withoutLight(training)), training.today])];
  const gaps = days.slice(1).map((back, i) => ({ last: days[i], back, days: daysBetween(days[i], back) }));
  // Someone who always trains once a week has no break.
  return gaps.filter((gap, i) => gap.days >= (i > 0 && gaps[i - 1].days >= AWAY.first ? AWAY.week : AWAY.first));
}

export interface Comeback extends Break {
  /** How long everything has one set less: in the first workout, for one week or for two. */
  easy: 'first' | 'week' | 'weeks';
}

/** The break the member is coming back from, the longest one that still counts. */
export function comebackOf(training: Training): Comeback | null {
  const since = (day: string) => daysBetween(day, training.today);
  const open = breaksOf(training).flatMap((gap): Comeback[] => {
    if (gap.days >= AWAY.weeks) return since(gap.back) < 14 ? [{ ...gap, easy: 'weeks' }] : [];
    if (gap.days >= AWAY.week) return since(gap.back) < 7 ? [{ ...gap, easy: 'week' }] : [];
    return gap.back === training.today && !withoutLight(training).workouts.some((w) => w.performed_on === gap.back) ? [{ ...gap, easy: 'first' }] : [];
  });
  return open.sort((a, b) => b.days - a.days)[0] ?? null;
}

/** The week of the program, from 1. It starts with the first workout on or after `from`, not with the answers. */
export const programWeekNumber = (training: Training, from: string): number => programWeek(training, from).week;

/**
 * The same, and whether it started again. After a long break, beginners and those still in their first weeks start again,
 * except after the breaks in `skip`, by their last day.
 */
export function programWeek(training: Training, from: string, beginner = false, skip: string[] = []): { week: number; again: boolean } {
  // The database keeps the date in UTC, which can be a day ahead of the member.
  const first = addDays(from, -1);
  const days = daysOfProgram(training).filter((d) => d >= first);
  let start = days.at(0);
  let again = false;
  for (const gap of breaksOf(training)) {
    if (!start || gap.days < AWAY.weeks || gap.last < start || skip.includes(gap.last)) continue;
    if (!beginner && weekSince(start, gap.last) > EASY_WEEKS) continue;
    start = days.find((d) => d >= gap.back) ?? training.today;
    again = true;
  }
  return { week: weekSince(start, training.today), again };
}

/** Every fifth week in a row is an easier one. A break starts the count again. */
export function isEasierWeek(training: Training): boolean {
  const days = [...daysOfProgram(training), training.today];
  let start = days[0];
  days.forEach((day, i) => { if (i > 0 && daysBetween(days[i - 1], day) >= BREAK_DAYS) start = day; });
  return weekSince(start, training.today) % (HARD_WEEKS + 1) === 0;
}

/** True after two workouts of the program in a row that felt hard. Not after a break, because the member has rested. */
export function isTired({ today, workouts }: Training): boolean {
  const last = workouts.filter((w) => w.performed_on <= today && !isExtra(w.name) && !isClass(w)).slice(0, 2);
  return last.length === 2 && last.every((w) => w.feeling === 'hard') && daysBetween(last[0].performed_on, today) < BREAK_DAYS;
}

/** Which round of exercises the member is in, from 0. */
export const blockOf = (week: number) => Math.floor((week - 1) / BLOCK_WEEKS);

/** A drop set has less weight on purpose, so it says nothing about the next one. */
function withoutDrops(sets: LoggedSet[]): LoggedSet[] {
  const normal = sets.filter((s) => s.type !== 'drop');
  return normal.length ? normal : sets;
}

/** Results of the last workouts with an exercise, newest first. */
export function lastResults({ today, workouts }: Training, id: string, count: number) {
  return workouts.filter((w) => w.performed_on <= today)
    .flatMap((w) => w.exercises.filter((e) => e.id === id).map((e) => ({ day: w.performed_on, sets: withoutDrops(e.sets), feeling: w.feeling })))
    .slice(0, count);
}

const reps = (set: LoggedSet) => set.reps ?? 0;
const allReach = (sets: LoggedSet[], high: number) => sets.length >= 2 && sets.every((s) => reps(s) >= high);
export const someMiss = (sets: LoggedSet[], low: number) => sets.some((s) => reps(s) < low);

/**
 * How many workouts in a row have to show the same before something changes: two, or one when the member says it felt that way too.
 * `careful` members never move up faster.
 */
const agree = (feeling: SavedWorkout['feeling'], expected: 'easy' | 'hard', careful = false) => (feeling === expected && !careful ? 1 : 2);

/** Own-weight exercises: true after two workouts in a row with the highest number in every set, or one that felt easy. Never after a hard one. */
export function isMastered(training: Training, id: string, [, high]: Range, careful = false): boolean {
  const last = lastResults(training, id, 2);
  const [newest] = last;
  if (!newest || newest.feeling === 'hard') return false;
  const needed = agree(newest.feeling, 'easy', careful);
  return last.length >= needed && last.slice(0, needed).every(({ sets }) => allReach(sets, high) && sets.every((s) => s.kg === undefined));
}

/** True after two workouts in a row below the lowest number, or one that felt hard. */
export function isTooHard(training: Training, id: string, [low]: Range): boolean {
  const last = lastResults(training, id, 2);
  const needed = agree(last[0]?.feeling, 'hard');
  return last.length >= needed && last.slice(0, needed).every(({ sets }) => someMiss(sets, low));
}

/** A weight is lifted in every set, and the lightest one counts. Null when a set had none. */
export const weightOf = (sets: LoggedSet[]) => (sets.length && sets.every((s) => s.kg !== undefined) ? Math.min(...sets.map((s) => s.kg!)) : null);

/** Whether the member stopped lifting for too long since this day. `travelled` when they still trained, but without weights. */
export function pausedSince(training: Training, since: string): 'break' | 'travelled' | null {
  const pause = (workouts: SavedWorkout[]) => {
    const days = [...daysTrained({ ...training, workouts }).filter((d) => d >= since), training.today];
    return days.some((day, i) => i > 0 && daysBetween(days[i - 1], day) >= BREAK_DAYS);
  };
  // A walk or a run in between doesn't keep the strength for a weight.
  const lifted = training.workouts.filter((w) => !isActivity(w.name));
  if (pause(lifted)) return 'break';
  // Travel workouts have no weights, so weeks with nothing else are a break for the weights.
  return pause(lifted.filter((w) => !isTravel(w.name))) ? 'travelled' : null;
}

export type WeightChange = 'up' | 'down' | 'break';

/** Whether today's weight should differ from last time's `kg`. Null keeps it, or means there is none yet. */
export function weightChange(training: Training, id: string, [low, high]: Range, careful = false): { kg: number; change: WeightChange; /** Changed after one workout, because of how it felt. */ felt?: true; /** The break was from weights, not from training. */ travelled?: true } | null {
  const [last, before] = lastResults(training, id, 2);
  if (!last) return null;
  const kg = weightOf(last.sets);
  if (kg === null) return null;

  const pause = pausedSince(training, last.day);
  if (pause) return { kg, change: 'break', ...(pause === 'travelled' && { travelled: true }) };

  if (agree(last.feeling, 'easy', careful) === 1 && allReach(last.sets, high)) return { kg, change: 'up', felt: true };
  if (last.feeling === 'hard' && someMiss(last.sets, low)) return { kg, change: 'down', felt: true };
  if (!before || weightOf(before.sets) !== kg) return null;
  if (last.feeling !== 'hard' && allReach(last.sets, high) && allReach(before.sets, high)) return { kg, change: 'up' };
  if (someMiss(last.sets, low) && someMiss(before.sets, low)) return { kg, change: 'down' };
  return null;
}
