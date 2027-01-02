import { FASTER_WALK, RUN_PLAN, SWIM_PLAN, WATCH_TRAINING, activityOf } from '../data/activities';
import { isNameOf } from '../i18n/workoutNames';
import { todayIso } from './date';
import type { SavedWorkout } from './training';

// The rules for workouts that a watch recorded. Reading them from the phone is in phoneWatch.ts, saving them in account/watch.ts.

/** A workout as the phone has it. Times are in milliseconds. */
export interface WatchSession {
  /** Its id on the phone. */
  record: string;
  /** Such as "walking". */
  type: string;
  start: number;
  end: number;
  /** The app that wrote it. */
  source: string;
}

/** One number from the phone, for a moment or a stretch of time. */
export interface Sample {
  start: number;
  end: number;
  value: number;
  source: string;
}

export interface Measured {
  meters: number | null;
  steps: number | null;
  kcal: number | null;
  /** Beats per minute, for each minute from the start. */
  heart: (number | null)[] | null;
}

/** A row of watch_workouts. */
export interface WatchWorkout extends Measured {
  id: string;
  /** Null once the member deleted the workout. */
  workout_id: string | null;
  started_at: string;
  ended_at: string;
  source: string;
}

const MINUTE = 60_000;
/** Shorter ones are mostly a watch that started by itself or a wrong button. */
export const SHORTEST = 5 * MINUTE;
/** The longest that the calendar takes, in minutes. */
const LONGEST = 600;
/** On connecting, the workouts of this many days before come along. */
export const DAYS_BACK = 7;

const activityOfType: Record<string, string> = {
  walking: 'activity-walk', running: 'activity-run', runningTreadmill: 'activity-run', cycling: 'activity-bike', bikingStationary: 'activity-bike',
  hiking: 'activity-hike', dancing: 'activity-dance', soccer: 'activity-football', yoga: 'activity-yoga',
  strengthTraining: WATCH_TRAINING, weightlifting: WATCH_TRAINING, calisthenics: WATCH_TRAINING, crossTraining: WATCH_TRAINING, bootCamp: WATCH_TRAINING, exerciseClass: WATCH_TRAINING, gymnastics: WATCH_TRAINING,
};
export const activityFor = (type: string) => (Object.hasOwn(activityOfType, type) ? activityOfType[type] : 'activity-other');

export const minutesOf = ({ start, end }: Pick<WatchSession, 'start' | 'end'>) => Math.min(LONGEST, Math.max(1, Math.round((end - start) / MINUTE)));
export const dayOf = ({ start }: Pick<WatchSession, 'start'>) => todayIso(new Date(start));

/** Whether two recordings are of the same workout: two apps may write it, or one app twice. */
const isSame = (a: Pick<WatchSession, 'start' | 'end'>, b: Pick<WatchSession, 'start' | 'end'>) =>
  Math.min(a.end, b.end) - Math.max(a.start, b.start) > Math.min(a.end - a.start, b.end - b.start) / 2;

const timesOf = (row: WatchWorkout) => ({ start: Date.parse(row.started_at), end: Date.parse(row.ended_at) });

/** The recordings that are not in the calendar yet, each workout once. */
export function newSessions(sessions: WatchSession[], known: WatchWorkout[]): WatchSession[] {
  const added: WatchSession[] = [];
  // The longest one of the same workout counts.
  for (const session of [...sessions].sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start)) {
    if (session.end - session.start < SHORTEST || session.end - session.start > 24 * 60 * MINUTE) continue;
    if (known.some((row) => isSame(timesOf(row), session)) || added.some((other) => isSame(other, session))) continue;
    added.push(session);
  }
  return added.sort((a, b) => a.start - b.start);
}

/** The recording of a row again, to see whether more of it has arrived since. */
export const sessionOf = (row: WatchWorkout, sessions: WatchSession[]) => sessions.find((s) => s.source === row.source && s.start === Date.parse(row.started_at));

/** What a workout of the calendar is for a watch: a kind of activity, or training. */
function kindOf(workout: SavedWorkout): string {
  const activity = activityOf(workout.exercises[0]?.id ?? '')?.id;
  if (activity === FASTER_WALK || isNameOf('Ecje e shpejtë', workout.name)) return 'activity-walk';
  if (activity === RUN_PLAN) return 'activity-run';
  // Swims from a watch come in as another activity.
  if (activity === SWIM_PLAN) return 'activity-other';
  return activity ?? WATCH_TRAINING;
}

/** Whether the calendar has it only because of the watch, and the member changed nothing about it. */
export const isFromWatch = (workout: Pick<SavedWorkout, 'exercises'>) => workout.exercises.length === 1 && workout.exercises[0].from === 'watch';
const isUntouched = (workout: SavedWorkout) => isFromWatch(workout) && !workout.note && !workout.tiredness && !workout.recovery && !workout.feeling;

/** The workout that the member wrote down for this recording, if there is one. */
export function writtenDown({ kind, day, minutes }: { kind: string; day: string; minutes: number }, workouts: SavedWorkout[], linked: Set<string>): SavedWorkout | undefined {
  const training = kind === WATCH_TRAINING;
  // A watch often runs through the warm-up and the way home, so training may differ more.
  const most = training ? Math.max(15, minutes / 2) : Math.max(5, minutes / 4);
  const apart = (w: SavedWorkout) => (w.minutes === null ? most : Math.abs(w.minutes - minutes));
  return workouts
    .filter((w) => w.performed_on === day && !linked.has(w.id) && !isFromWatch(w) && kindOf(w) === kind && apart(w) <= most)
    .sort((a, b) => apart(a) - apart(b))[0];
}

/** Workouts that came from the watch first and were written down by the member later: they become one. */
export function writtenLater(rows: WatchWorkout[], workouts: SavedWorkout[]): { row: WatchWorkout; copy: SavedWorkout; written: SavedWorkout }[] {
  const linked = new Set(rows.flatMap((row) => row.workout_id ?? []));
  return rows.flatMap((row) => {
    const copy = workouts.find((w) => w.id === row.workout_id);
    if (!copy || !isUntouched(copy)) return [];
    const written = writtenDown({ kind: copy.exercises[0].id, day: copy.performed_on, minutes: copy.minutes ?? minutesOf(timesOf(row)) }, workouts, linked);
    if (!written) return [];
    linked.add(written.id);
    return [{ row, copy, written }];
  });
}

/** How much of something fell into the workout, from the app that recorded it. Null when that app wrote nothing. */
export function amountIn(samples: Sample[], { start, end, source }: Pick<WatchSession, 'start' | 'end' | 'source'>): number | null {
  const own = samples.filter((s) => s.source === source && s.end > s.start && s.end > start && s.start < end);
  // Some apps write one number for the workout next to the ones of the whole day. Adding both would count twice.
  const whole = own.filter((s) => Math.abs(s.start - start) <= 1.5 * MINUTE && Math.abs(s.end - end) <= 1.5 * MINUTE);
  if (whole.length) return Math.max(...whole.map((s) => s.value));
  // A number for hours says nothing about this workout.
  const parts = own.filter((s) => s.end - s.start <= end - start);
  if (!parts.length) return null;
  // Zepp writes steps for every ten minutes. In a block that the workout only touches, the pace of the workout says how many can belong to it.
  const shared = (s: Sample) => Math.min(s.end, end) - Math.max(s.start, start);
  const pace = Math.max(0, ...parts.filter((s) => shared(s) >= 0.8 * (s.end - s.start)).map((s) => s.value / shared(s)));
  return parts.reduce((sum, s) => sum + (pace ? Math.min(s.value, pace * shared(s)) : (s.value * shared(s)) / (s.end - s.start)), 0);
}

/** One number for each minute. The app that recorded the workout goes first. */
export function heartByMinute(samples: Sample[], session: Pick<WatchSession, 'start' | 'end' | 'source'>): (number | null)[] | null {
  const { start, end, source } = session;
  const inside = samples.filter((s) => s.start >= start && s.start < end && s.value >= 25 && s.value <= 250);
  const own = inside.filter((s) => s.source === source);
  if (!own.length) return null;
  const minutes = Array.from({ length: Math.min(LONGEST, Math.ceil((end - start) / MINUTE)) }, () => [] as number[]);
  for (const s of own) minutes[Math.floor((s.start - start) / MINUTE)]?.push(s.value);
  return minutes.map((all) => (all.length ? Math.round(all.reduce((a, b) => a + b, 0) / all.length) : null));
}

/** Within what the database takes. */
export const whole = (value: number | null, most: number) => (value === null || Math.round(value) < 1 || value > most ? null : Math.round(value));

const count = (heart: Measured['heart']) => heart?.filter((bpm) => bpm !== null).length ?? 0;
/** Watches send in pieces. A later look only counts when it has more. */
export const hasMore = (now: Measured, before: Measured) =>
  count(now.heart) > count(before.heart) || (['meters', 'steps', 'kcal'] as const).some((part) => (now[part] ?? 0) > (before[part] ?? 0));
export const together = (now: Measured, before: Measured): Measured => ({
  meters: now.meters ?? before.meters, steps: now.steps ?? before.steps, kcal: now.kcal ?? before.kcal,
  heart: count(now.heart) >= count(before.heart) ? now.heart : before.heart,
});

// What the member sees.

export function averageHeart(heart: Measured['heart']): number | null {
  const known = heart?.filter((bpm) => bpm !== null) ?? [];
  return known.length ? Math.round(known.reduce((a, b) => a + b, 0) / known.length) : null;
}

/** Kilometers an hour, from the distance and the time: the speed that apps write is not always right. */
export function speedOf(row: WatchWorkout): number | null {
  const { start, end } = timesOf(row);
  return row.meters ? Math.round((row.meters / 1000 / ((end - start) / 3_600_000)) * 10) / 10 : null;
}

export type Zone = 'easy' | 'moderate' | 'hard';
export const zones: Zone[] = ['easy', 'moderate', 'hard'];

/*
 * Approved by the trainer on 29/12/2026.
 * The highest heart rate is estimated as 208 - 0.7 x age. Moderate is from 64% of it, and hard from 77%.
 */
const HIGHEST = { from: 208, perYear: 0.7 };
const FROM = { moderate: 0.64, hard: 0.77 };

/** The first heart rate of moderate and of hard. */
export function zoneLimits(age: number): { moderate: number; hard: number } {
  const highest = HIGHEST.from - HIGHEST.perYear * age;
  return { moderate: Math.round(highest * FROM.moderate), hard: Math.round(highest * FROM.hard) };
}

export const zoneOf = (bpm: number, limits: { moderate: number; hard: number }): Zone => (bpm >= limits.hard ? 'hard' : bpm >= limits.moderate ? 'moderate' : 'easy');

/** Minutes in each zone. */
export function zoneMinutes(heart: (number | null)[], limits: { moderate: number; hard: number }): Record<Zone, number> {
  const sum = { easy: 0, moderate: 0, hard: 0 };
  for (const bpm of heart) if (bpm !== null) sum[zoneOf(bpm, limits)]++;
  return sum;
}
