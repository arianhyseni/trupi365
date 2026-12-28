import type { LogKind } from '../data/logging';
import { oneRepMax } from './oneRepMax';
import type { LoggedExercise, LoggedSet, SavedWorkout } from './training';

/** kg: the heaviest weight. reps: the most repetitions with this weight or more. seconds: the longest hold. */
export type RecordKind = 'kg' | 'reps' | 'seconds';

export interface NewRecord {
  kind: RecordKind;
  /** The set that broke it. */
  set: LoggedSet;
  /** The best number until now. */
  before: number;
}

export interface ExerciseRecord extends NewRecord {
  id: string;
  name: string;
}

type Logged = Pick<LoggedExercise, 'id' | 'kind'>;

/** Only sets have records. The time of a class or a walk is not one. */
export const hasRecords = (kind: LogKind) => kind === 'weight' || kind === 'reps' || kind === 'time';

const setsOf = (workouts: SavedWorkout[], { id, kind }: Logged) =>
  workouts.flatMap((w) => w.exercises).filter((e) => e.id === id && e.kind === kind).flatMap((e) => e.sets);

const most = (sets: LoggedSet[], field: 'kg' | 'reps' | 'seconds') => Math.max(0, ...sets.map((s) => s[field] ?? 0));

/** What a set is better at than every set before it. Null when it is no record. */
function beats(kind: LogKind, set: LoggedSet, before: LoggedSet[]): NewRecord | null {
  if (!hasRecords(kind)) return null;
  const found = (of: RecordKind, value: number, best: number): NewRecord | null => (value > best ? { kind: of, set, before: best } : null);
  if (kind === 'time') return found('seconds', set.seconds ?? 0, most(before, 'seconds'));
  const kg = set.kg ?? 0;
  return found('kg', kg, most(before, 'kg')) ?? found('reps', set.reps ?? 0, most(before.filter((s) => (s.kg ?? 0) >= kg), 'reps'));
}

/**
 * The record that a set just broke. `past` holds the workouts before this one, and `earlier` the sets already done today.
 * The first workout with an exercise only sets the start, so it breaks nothing.
 */
export function newRecord(past: SavedWorkout[], exercise: Logged, earlier: LoggedSet[], set: LoggedSet): NewRecord | null {
  const known = setsOf(past, exercise);
  return known.length ? beats(exercise.kind, set, [...known, ...earlier]) : null;
}

/** The workouts before this one. `history` is newest first, and may hold the workout itself. */
export function workoutsBefore(history: SavedWorkout[], { id, performed_on }: Pick<SavedWorkout, 'id' | 'performed_on'>): SavedWorkout[] {
  const own = history.findIndex((w) => w.id === id);
  return history.filter((w, i) => (own >= 0 ? i > own : w.performed_on <= performed_on));
}

/** The records of a whole workout, at most one for each exercise: more weight comes before more repetitions, then the last one broken. */
export function recordsIn(workout: SavedWorkout, history: SavedWorkout[]): ExerciseRecord[] {
  const past = workoutsBefore(history, workout);
  return workout.exercises.flatMap(({ id, name, kind, sets }) => {
    const known = setsOf(past, { id, kind });
    if (!known.length) return [];
    const broken = sets.flatMap((set, i) => beats(kind, set, [...known, ...sets.slice(0, i)]) ?? []);
    const best = broken.filter((r) => r.kind === 'kg').at(-1) ?? broken.at(-1);
    // What it was before today, not before the last set.
    return best ? [{ id, name, ...best, before: best.kind === 'reps' ? most(known.filter((s) => (s.kg ?? 0) >= (best.set.kg ?? 0)), 'reps') : most(known, best.kind) }] : [];
  });
}

/** Kilograms moved: weight times repetitions, twice when the repetitions are for each side. */
export const kgOf = ({ perSide, sets }: Pick<LoggedExercise, 'perSide' | 'sets'>) =>
  sets.reduce((sum, s) => sum + (s.kg ?? 0) * (s.reps ?? 0) * (perSide ? 2 : 1), 0);

export const totalKg = (workouts: Pick<SavedWorkout, 'exercises'>[]) => Math.round(workouts.flatMap((w) => w.exercises).reduce((sum, e) => sum + kgOf(e), 0));

/** The best estimated maximum of these sets in kilograms, or null without a set of 1 to 12 repetitions with a weight. */
export function bestMax(sets: LoggedSet[]): number | null {
  const all = sets.flatMap((s) => oneRepMax(s.kg ?? 0, s.reps ?? 0) ?? []);
  return all.length ? Math.round(Math.max(...all) * 2) / 2 : null;
}

export interface Best {
  value: number;
  /** The set it comes from. */
  set: LoggedSet;
  /** yyyy-mm-dd */
  date: string;
}

export interface Session {
  workoutId: string;
  workout: string;
  date: string;
  sets: LoggedSet[];
  kind: LogKind;
  perSide: boolean;
}

export interface ExerciseHistory {
  id: string;
  name: string;
  kind: LogKind;
  /** Newest first. */
  sessions: Session[];
  best: Partial<Record<RecordKind | 'max', Best>>;
}

/** Every exercise ever done with its sets and its best results. The one done last comes first. */
export function exerciseHistories(workouts: SavedWorkout[]): ExerciseHistory[] {
  const found = new Map<string, ExerciseHistory>();
  for (const { id: workoutId, name: workout, performed_on: date, exercises } of workouts) {
    for (const { id, name, kind, perSide, sets } of exercises) {
      if (!hasRecords(kind) || !sets.length) continue;
      const history = found.get(id) ?? found.set(id, { id, name, kind, sessions: [], best: {} }).get(id)!;
      history.sessions.push({ workoutId, workout, date, sets, kind, perSide });
    }
  }
  for (const history of found.values()) {
    // Oldest first, so a result belongs to the day it was reached for the first time.
    for (const { date, sets } of [...history.sessions].reverse()) for (const set of sets) {
      const keep = (kind: RecordKind | 'max', value: number | undefined) => { if (value && value > (history.best[kind]?.value ?? 0)) history.best[kind] = { value, set, date }; };
      keep('kg', set.kg);
      // With a weight, the repetitions belong to it.
      if (set.kg === undefined) keep('reps', set.reps);
      keep('seconds', set.seconds);
      keep('max', bestMax([set]) ?? undefined);
    }
  }
  return [...found.values()];
}
