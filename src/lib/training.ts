import type { Range, Slot } from '../data/fitnessProgram';
import type { LogKind } from '../data/logging';
import { isCardio } from '../data/ownExtras';
import { nameToSave } from '../data/plans';
import { t } from '../i18n';
import { formatNumber } from './text';

/** Results are saved as numbers and typed as text. */
export type Field = 'kg' | 'reps' | 'seconds' | 'meters';
/** Without one it is a normal set. drop: right after another one, with less weight. failure: until no repetition was left. */
export type SetType = 'drop' | 'failure';
export interface LoggedSet extends Partial<Record<Field, number>> {
  type?: SetType;
  /** How hard it was, from 6 to 10. With 10, no repetition was left. */
  rpe?: number;
}

export type Feeling = 'easy' | 'right' | 'hard';

export interface LoggedExercise {
  id: string;
  /** Kept with the results, so old workouts still read well after a name changes. */
  name: string;
  kind: LogKind;
  perSide: boolean;
  /** Never empty. All of them count for totals, records and the next weight. */
  sets: LoggedSet[];
  /** Kept apart, because they never count. */
  warmUps?: LoggedSet[];
  note?: string;
  /** Exercises with the same number were done in turns. */
  superset?: number;
  /** The exercises of a class, which has only its time as a result. Classes saved before 28 December 2026 don't have them. */
  moves?: string[];
}

export interface SavedWorkout {
  id: string;
  name: string;
  /** yyyy-mm-dd */
  performed_on: string;
  minutes: number | null;
  exercises: LoggedExercise[];
  /** How it felt. Asked after classes and after workouts of a personal program. */
  feeling?: Feeling | null;
  /** The diary, in the member's own words. */
  note?: string | null;
  /** From 1, not at all, to 5, very. */
  tiredness?: number | null;
  /** How rested the member was before the workout, from 1 to 5. */
  recovery?: number | null;
}

/** How an exercise of the week is trained and written down. */
export interface ExercisePlan {
  id: string;
  name: string;
  kind: LogKind;
  optionalWeight: boolean;
  perSide: boolean;
  /** The amount for one set, such as "8–10". */
  target: string;
  /** The lowest and highest repetitions of a personal program. */
  range?: Range;
  /** Filled in beforehand when the plan gives one exact number. */
  preset: LoggedSet;
  rest: number;
  sets: number;
  /** Only exercises of a personal program can be swapped. */
  slot?: Slot;
  /** The exercises in this part of a class. */
  moves?: string[];
  /** Part of a program that the member made. */
  own?: true;
  /** In a round with others, with this many seconds of rest after the last one. The exercises before it are done to the end first. */
  circuit?: { roundRest: number };
}

export interface DraftSet extends Partial<Record<Field, string>> {
  done: boolean;
}

export interface DraftExercise extends Omit<ExercisePlan, 'sets'> {
  sets: DraftSet[];
}

/** A workout that is being filled in. */
export interface Draft {
  id: string;
  name: string;
  date: string;
  circuit: boolean;
  /** Minutes for as many rounds as possible. */
  timed?: number;
  exercises: DraftExercise[];
}

export const fieldsOf: Record<LogKind, Field[]> = {
  weight: ['kg', 'reps'],
  reps: ['reps'],
  time: ['seconds'],
  clock: ['seconds'],
  distance: ['meters', 'seconds'],
};

export const fieldNames: Record<Field, string> = { kg: 'kg', reps: t('përsëritje'), seconds: t('sekonda'), meters: t('metra') };

const limits: Record<Field, number> = { kg: 999, reps: 999, seconds: 5999, meters: 9999 };

/** The time of a swim or a class reads as minutes and seconds, a hold only as seconds. */
export const isClock = (kind: LogKind, field: Field) => (kind === 'distance' || kind === 'clock') && field === 'seconds';

export const formatClock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function formatField(kind: LogKind, field: Field, value: number): string {
  return isClock(kind, field) ? formatClock(value) : formatNumber(value);
}

/** The number someone typed, or null when it can't be used. */
export function parseField(kind: LogKind, field: Field, text: string): number | null {
  const typed = text.trim();
  let value: number;
  if (isClock(kind, field) && typed.includes(':')) {
    const match = /^(\d{1,2}):([0-5]\d)$/.exec(typed);
    if (!match) return null;
    value = Number(match[1]) * 60 + Number(match[2]);
  } else {
    if (!(field === 'kg' ? /^\d{1,3}([.,]\d{1,2})?$/ : /^\d{1,4}$/).test(typed)) return null;
    value = Number(typed.replace(',', '.'));
  }
  return value > 0 && value <= limits[field] ? value : null;
}

/** Adds the colon while someone types a time: 212 becomes 2:12. */
export function typeClock(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, -2)}:${digits.slice(-2)}` : digits;
}

export function newDraft(workout: { name: string; circuit: boolean; timed?: number; plans: ExercisePlan[] }, date: string): Draft {
  return { id: crypto.randomUUID(), name: nameToSave(workout.name), date, circuit: workout.circuit, ...(workout.timed && { timed: workout.timed }), exercises: workout.plans.map(draftExercise) };
}

export function draftExercise({ sets, ...plan }: ExercisePlan): DraftExercise {
  return { ...plan, sets: Array.from({ length: sets }, () => ({ done: false })) };
}

/** Opens a saved workout for changes. */
export function draftOf(workout: SavedWorkout): Draft {
  return {
    id: workout.id,
    name: workout.name,
    date: workout.performed_on,
    circuit: false,
    exercises: workout.exercises.map(({ sets, ...exercise }) => ({
      ...exercise,
      // Someone who left the weight out before can do so again.
      optionalWeight: exercise.kind === 'weight' && sets.some((set) => set.kg === undefined),
      target: '',
      preset: {},
      rest: 0,
      sets: sets.map((set) => ({ ...textOf(exercise.kind, set), done: true })),
    })),
  };
}

function textOf(kind: LogKind, set: LoggedSet): Partial<Record<Field, string>> {
  return Object.fromEntries(fieldsOf[kind].map((field) => [field, set[field] === undefined ? '' : formatField(kind, field, set[field])]));
}

/** What the fields of a set show: typed values first, then last time's, then the set above, then the plan. */
export function shownSet({ kind, sets, preset }: DraftExercise, index: number, last?: LoggedSet[]): Partial<Record<Field, string>> {
  const lastText = (i: number, field: Field) => {
    const before = last?.[i];
    if (!before) return undefined;
    return before[field] === undefined ? '' : formatField(kind, field, before[field]);
  };
  const show = (i: number, field: Field): string => {
    const typed = sets[i][field];
    if (typed !== undefined) return typed;
    const before = lastText(i, field);
    if (i > 0) {
      const above = show(i - 1, field);
      // A new weight is meant for the sets below it too.
      if (before === undefined || (field === 'kg' && above !== lastText(i - 1, field))) return above;
    }
    const planned = preset[field];
    return before ?? (planned === undefined ? '' : formatField(kind, field, planned));
  };
  return Object.fromEntries(fieldsOf[kind].map((field) => [field, show(index, field)]));
}

/** The set as numbers, or the first field that still needs a usable value. */
export function readSet({ kind, optionalWeight }: Pick<DraftExercise, 'kind' | 'optionalWeight'>, text: Partial<Record<Field, string>>): { set: LoggedSet } | { missing: Field } {
  const set: LoggedSet = {};
  for (const field of fieldsOf[kind]) {
    const typed = text[field] ?? '';
    if (field === 'kg' && optionalWeight && (!typed.trim() || Number(typed.replace(',', '.')) === 0)) continue;
    const value = parseField(kind, field, typed);
    if (value === null) return { missing: field };
    set[field] = value;
  }
  return { set };
}

/** Ticks a set with the numbers on the screen, also when the member changed none of them. */
export const tickSet = (exercise: DraftExercise, index: number, shown: Partial<Record<Field, string>>): DraftExercise =>
  ({ ...exercise, sets: exercise.sets.map((set, i) => (i === index ? { ...shown, done: true } : set)) });

/** Only ticked sets are saved, and only exercises that have one. */
export function toSaved(draft: Draft, minutes: number | null): SavedWorkout {
  const exercises = draft.exercises.map((exercise): LoggedExercise => ({
    id: exercise.id,
    name: exercise.name,
    kind: exercise.kind,
    perSide: exercise.perSide,
    sets: exercise.sets.flatMap((text) => {
      if (!text.done) return [];
      const read = readSet(exercise, text);
      return 'set' in read ? [read.set] : [];
    }),
    ...(exercise.moves && { moves: exercise.moves }),
  }));
  return { id: draft.id, name: draft.name, performed_on: draft.date, minutes, exercises: exercises.filter((e) => e.sets.length > 0) };
}

/** A class is saved only as the time of its parts. */
export const isClass = ({ exercises }: Pick<SavedWorkout, 'exercises'>) => exercises.every((e) => e.kind === 'clock' && !isCardio(e.id));

/** One set in words, such as "12,5 kg × 10". */
export function setText(kind: LogKind, set: LoggedSet): string {
  if (kind === 'weight') return set.kg === undefined ? `${set.reps}` : `${formatNumber(set.kg)}\u00a0kg × ${set.reps}`;
  if (kind === 'time') return `${set.seconds}\u00a0s`;
  if (kind === 'clock') return formatClock(set.seconds ?? 0);
  if (kind === 'distance') return `${set.meters}\u00a0m, ${formatClock(set.seconds ?? 0)}`;
  return `${set.reps}`;
}

/** Results of an exercise in the last workout before this one. `history` is newest first. */
export function lastTime(history: SavedWorkout[], draft: Pick<Draft, 'id' | 'date'>, exerciseId: string): LoggedSet[] | undefined {
  const own = history.findIndex((w) => w.id === draft.id);
  return history
    // A saved workout only looks at what comes after it in the list. A new one also counts the same day.
    .filter((w, i) => (own >= 0 ? i > own : w.performed_on <= draft.date))
    .flatMap((w) => w.exercises)
    .find((e) => e.id === exerciseId)?.sets;
}

export const doneSets = (exercise: DraftExercise) => exercise.sets.filter((s) => s.done).length;
export const openSets = (draft: Draft) => draft.exercises.reduce((sum, e) => sum + e.sets.length - doneSets(e), 0);

/** The exercise to do after this one, or null when no other exercise has sets left. */
export function nextExercise({ exercises, circuit }: Draft, current: number): number | null {
  const following = exercises.map((_, i) => (current + 1 + i) % exercises.length).filter((i) => i !== current && doneSets(exercises[i]) < exercises[i].sets.length);
  if (!following.length) return null;
  const inRound = following.filter((i) => circuit || exercises[i].circuit);
  if (!(circuit || exercises[current].circuit) || !inRound.length) return following[0];
  // In a circuit, the round that is furthest behind comes first.
  const round = Math.min(...inRound.map((i) => doneSets(exercises[i])));
  return inRound.find((i) => doneSets(exercises[i]) === round) ?? following[0];
}

const inCircuit = ({ exercises }: Draft) => exercises.filter((e) => e.circuit);

/** Rest after a set of this exercise. The last one of a round is followed by a longer rest. */
export function restAfter(draft: Draft, { circuit, rest }: DraftExercise): number {
  const done = inCircuit(draft).map(doneSets);
  return circuit && rest && done.every((n) => n === done[0]) ? circuit.roundRest : rest;
}

/** Adds a round when all are done, for a circuit that runs against the clock. */
export const withNextRound = (draft: Draft): Draft =>
  (inCircuit(draft).some((e) => doneSets(e) < e.sets.length) ? draft : { ...draft, exercises: draft.exercises.map((e) => (e.circuit ? { ...e, sets: [...e.sets, { done: false }] } : e)) });

/** Takes away a round that nobody started, when the time is over. */
export function withoutEmptyRound(draft: Draft): Draft {
  const empty = inCircuit(draft).every((e) => e.sets.length > 1 && doneSets(e) === e.sets.length - 1);
  return empty ? { ...draft, exercises: draft.exercises.map((e) => (e.circuit ? { ...e, sets: e.sets.filter((s) => s.done) } : e)) } : draft;
}
