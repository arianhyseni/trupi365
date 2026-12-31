import type { Range, Slot } from '../data/fitnessProgram';
import type { LogKind } from '../data/logging';
import { isActivityId } from '../data/activities';
import { isCardio } from '../data/ownExtras';
import { nameToSave } from '../data/plans';
import { t } from '../i18n';
import type { Advice } from './ownRules';
import { withoutLonely } from './superset';
import { formatNumber } from './text';
import { readUnit, toKg, toShown, weightText, type Unit } from './units';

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
  /** Which run of the running program it was, from 1. Missing when it was not done to its end. */
  step?: number;
  /** The watch brought it, and the member did not change it since. */
  from?: 'watch';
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
  /** Today's weight by a rule of the member. It takes the place of the usual suggestion. */
  advice?: Advice;
  /** In a round with others, with this many seconds of rest after the last one. The exercises before it are done to the end first. */
  circuit?: { roundRest: number };
  /** Done in turns with the exercises that have the same number. */
  superset?: number;
}

/** What the fields of a set show. Weights are in the unit of the member. */
export type SetTexts = Partial<Record<Field, string>>;
export interface DraftSet extends SetTexts {
  done: boolean;
  /** Warm-ups stand before the other sets, and are saved apart from them. */
  type?: SetType | 'warmup';
  /** The warm-up that the site puts before the first exercise with a weight. Its weight follows the working weight. */
  light?: true;
  rpe?: number;
}

export interface DraftExercise extends Omit<ExercisePlan, 'sets'> {
  sets: DraftSet[];
  note?: string;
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

export const fieldNames: Record<Exclude<Field, 'kg'>, string> = { reps: t('përsëritje'), seconds: t('sekonda'), meters: t('metra') };
export const fieldName = (field: Field): string => (field === 'kg' ? readUnit() : fieldNames[field]);

const limits: Record<Exclude<Field, 'kg'>, number> = { reps: 999, seconds: 5999, meters: 9999 };
/** The heaviest weight that can be typed. Both are nearly the same. */
export const mostWeight: Record<Unit, number> = { kg: 999, lb: 2200 };

/** The time of a swim or a class reads as minutes and seconds, a hold only as seconds. */
export const isClock = (kind: LogKind, field: Field) => (kind === 'distance' || kind === 'clock') && field === 'seconds';

export const formatClock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** A weight is already in the unit of the member here. */
export function formatField(kind: LogKind, field: Field, value: number): string {
  return isClock(kind, field) ? formatClock(value) : formatNumber(value);
}

/** The number someone typed, or null when it can't be used. A weight stays in the unit of the member. */
export function parseField(kind: LogKind, field: Field, text: string): number | null {
  const typed = text.trim();
  let value: number;
  if (isClock(kind, field) && typed.includes(':')) {
    const match = /^(\d{1,2}):([0-5]\d)$/.exec(typed);
    if (!match) return null;
    value = Number(match[1]) * 60 + Number(match[2]);
  } else {
    if (!(field === 'kg' ? /^\d{1,4}([.,]\d{1,2})?$/ : /^\d{1,4}$/).test(typed)) return null;
    value = Number(typed.replace(',', '.'));
  }
  return value > 0 && value <= (field === 'kg' ? mostWeight[readUnit()] : limits[field]) ? value : null;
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
    exercises: workout.exercises.map(({ sets, warmUps = [], ...exercise }) => ({
      ...exercise,
      // Someone who left the weight out before can do so again.
      optionalWeight: exercise.kind === 'weight' && sets.some((set) => set.kg === undefined),
      target: '',
      preset: {},
      rest: 0,
      sets: [
        ...warmUps.map((set): DraftSet => ({ ...textOf(exercise.kind, set), type: 'warmup', done: true })),
        ...sets.map((set): DraftSet => ({ ...textOf(exercise.kind, set), ...(set.type && { type: set.type }), ...(set.rpe && { rpe: set.rpe }), done: true })),
      ],
    })),
  };
}

const fieldText = (kind: LogKind, set: LoggedSet, field: Field): string =>
  (set[field] === undefined ? '' : formatField(kind, field, field === 'kg' ? toShown(set.kg!) : set[field]));

const textOf = (kind: LogKind, set: LoggedSet): SetTexts => Object.fromEntries(fieldsOf[kind].map((field) => [field, fieldText(kind, set, field)]));

const isWarmUp = ({ type }: DraftSet) => type === 'warmup';
/** The sets that count, without warm-ups. */
export const workingSets = ({ sets }: Pick<DraftExercise, 'sets'>) => sets.filter((s) => !isWarmUp(s));
/** The place of a set among those of its own kind, warm-ups or not. From 0. */
export const placeOf = (sets: DraftSet[], index: number) => sets.slice(0, index).filter((s) => isWarmUp(s) === isWarmUp(sets[index])).length;

/** What the fields of a set show: typed values first, then last time's, then the set above, then the plan. */
export function shownSet({ kind, sets, preset }: DraftExercise, index: number, last?: LoggedSet[]): SetTexts {
  const lastText = (i: number, field: Field) => {
    const before = isWarmUp(sets[i]) ? undefined : last?.[placeOf(sets, i)];
    return before && fieldText(kind, before, field);
  };
  /** The set to go on from. The lower weight of a drop set is only for that set. */
  const aboveOf = (i: number) => sets.findLastIndex((s, n) => n < i && isWarmUp(s) === isWarmUp(sets[i]) && (s.type !== 'drop' || sets[i].type === 'drop'));
  const show = (i: number, field: Field): string => {
    const typed = sets[i][field];
    if (typed !== undefined) return typed;
    const before = lastText(i, field);
    const from = aboveOf(i);
    if (from >= 0) {
      const above = show(from, field);
      // A new weight is meant for the sets below it too.
      if (before === undefined || (field === 'kg' && above !== lastText(from, field))) return above;
    }
    return before ?? fieldText(kind, preset, field);
  };
  return Object.fromEntries(fieldsOf[kind].map((field) => [field, show(index, field)]));
}

/** The set as numbers, or the first field that still needs a usable value. */
export function readSet({ kind, optionalWeight }: Pick<DraftExercise, 'kind' | 'optionalWeight'>, text: SetTexts): { set: LoggedSet } | { missing: Field } {
  const set: LoggedSet = {};
  for (const field of fieldsOf[kind]) {
    const typed = text[field] ?? '';
    if (field === 'kg' && optionalWeight && (!typed.trim() || Number(typed.replace(',', '.')) === 0)) continue;
    const value = parseField(kind, field, typed);
    if (value === null) return { missing: field };
    set[field] = field === 'kg' ? toKg(value) : value;
  }
  return { set };
}

/** Ticks a set with the numbers on the screen, also when the member changed none of them. */
export const tickSet = (exercise: DraftExercise, index: number, shown: SetTexts): DraftExercise =>
  ({ ...exercise, sets: exercise.sets.map((set, i) => (i === index ? { ...set, ...shown, done: true } : set)) });

/** Whether a set could be taken out: at least one that counts has to stay. */
export const mayRemoveSet = (exercise: DraftExercise, set: DraftSet) => set.type === 'warmup' || workingSets(exercise).length > 1;
/** Changes the kind of a set. Warm-ups stand first, and one set always counts. */
export function withSet(exercise: DraftExercise, index: number, change: Pick<DraftSet, 'type' | 'rpe'>): { exercise: DraftExercise; index: number } {
  const changed: DraftSet = { ...exercise.sets[index], ...change };
  const sets = exercise.sets.map((s, i) => (i === index ? changed : s));
  const ordered = [...sets.filter((s) => s.type === 'warmup'), ...sets.filter((s) => s.type !== 'warmup')];
  if (ordered.every((s) => s.type === 'warmup')) ordered.push({ done: false });
  return { exercise: { ...exercise, sets: ordered }, index: ordered.indexOf(changed) };
}
/** Puts new warm-ups in place of the ones that nobody did yet. */
export const withWarmUps = (exercise: DraftExercise, warmUps: DraftSet[]): DraftExercise =>
  ({ ...exercise, sets: [...exercise.sets.filter((s) => s.type === 'warmup' && s.done), ...warmUps, ...workingSets(exercise)] });

/** Only ticked sets are saved, and only exercises that have one besides warm-ups. */
export function toSaved(draft: Draft, minutes: number | null): SavedWorkout {
  const exercises = draft.exercises.map((exercise): LoggedExercise => {
    const read = (sets: DraftSet[]) => sets.flatMap((text): LoggedSet[] => {
      const result = text.done && readSet(exercise, text);
      if (!result || !('set' in result)) return [];
      const { type, rpe } = text;
      return [{ ...result.set, ...(type && type !== 'warmup' && { type }), ...(rpe && type !== 'warmup' && { rpe }) }];
    });
    const warmUps = read(exercise.sets.filter(isWarmUp));
    const note = exercise.note?.trim();
    return {
      id: exercise.id,
      name: exercise.name,
      kind: exercise.kind,
      perSide: exercise.perSide,
      sets: read(workingSets(exercise)),
      ...(warmUps.length > 0 && { warmUps }),
      ...(note && { note }),
      ...(exercise.superset !== undefined && { superset: exercise.superset }),
      ...(exercise.moves && { moves: exercise.moves }),
    };
  }).filter((e) => e.sets.length > 0);
  return { id: draft.id, name: draft.name, performed_on: draft.date, minutes, exercises: withoutLonely(exercises) };
}

/** Shows the typed weights in another unit. */
export const inUnit = (draft: Draft, from: Unit, to: Unit): Draft => (from === to ? draft : {
  ...draft,
  exercises: draft.exercises.map((e) => ({
    ...e,
    sets: e.sets.map((set) => {
      const typed = Number(set.kg?.replace(',', '.'));
      return typed > 0 ? { ...set, kg: formatNumber(Math.round(toShown(toKg(typed, from), to) * 100) / 100) } : set;
    }),
  })),
});

/** A class is saved only as the time of its parts. */
export const isClass = ({ exercises }: Pick<SavedWorkout, 'exercises'>) => exercises.every((e) => e.kind === 'clock' && !isCardio(e.id) && !isActivityId(e.id));

/** "5,2 km" */
export const distanceText = (meters: number) => `${formatNumber(Math.round(meters / 10) / 100)}\u00a0km`;

/** One set in words, such as "12,5 kg × 10". */
export function setText(kind: LogKind, set: LoggedSet): string {
  if (kind === 'weight') return set.kg === undefined ? `${set.reps}` : `${weightText(set.kg)} × ${set.reps}`;
  if (kind === 'time') return `${set.seconds}\u00a0s`;
  if (kind === 'clock') return [set.meters && distanceText(set.meters), formatClock(set.seconds ?? 0)].filter(Boolean).join(', ');
  if (kind === 'distance') return `${set.meters}\u00a0m, ${formatClock(set.seconds ?? 0)}`;
  return `${set.reps}`;
}

/** An exercise in the last workout before this one that had it. `history` is newest first. */
export function lastLogged(history: SavedWorkout[], draft: Pick<Draft, 'id' | 'date'>, exerciseId: string): LoggedExercise | undefined {
  const own = history.findIndex((w) => w.id === draft.id);
  return history
    // A saved workout only looks at what comes after it in the list. A new one also counts the same day.
    .filter((w, i) => (own >= 0 ? i > own : w.performed_on <= draft.date))
    .flatMap((w) => w.exercises)
    .find((e) => e.id === exerciseId);
}
export const lastTime = (...search: Parameters<typeof lastLogged>): LoggedSet[] | undefined => lastLogged(...search)?.sets;

/** Working sets that are ticked. Warm-ups never count. */
export const doneSets = (exercise: DraftExercise) => workingSets(exercise).filter((s) => s.done).length;
const setsLeft = (exercise: DraftExercise) => workingSets(exercise).length - doneSets(exercise);
export const openSets = (draft: Draft) => draft.exercises.reduce((sum, e) => sum + setsLeft(e), 0);

/** The set to do now, or -1 when all are done. Warm-ups that nobody ticked are skipped once the real sets have begun. */
export function openSet(exercise: DraftExercise): number {
  const begun = doneSets(exercise) > 0;
  return setsLeft(exercise) > 0 ? exercise.sets.findIndex((s) => !s.done && !(begun && isWarmUp(s))) : -1;
}

const inSuperset = (exercises: DraftExercise[], current: number) => exercises.map((_, i) => i).filter((i) => exercises[current].superset !== undefined && exercises[i].superset === exercises[current].superset);

/** The exercise of the superset that comes now: the one that is furthest behind. Null when it is over, or when there is none. */
export function nextInSuperset({ exercises }: Draft, current: number): number | null {
  const open = inSuperset(exercises, current).filter((i) => setsLeft(exercises[i]) > 0);
  if (!open.length) return null;
  const round = Math.min(...open.map((i) => doneSets(exercises[i])));
  const next = open.filter((i) => doneSets(exercises[i]) === round);
  return next.find((i) => i > current) ?? next[0];
}

/** The exercise to do after this one, or null when no other exercise has sets left. */
export function nextExercise(draft: Draft, current: number): number | null {
  const { exercises, circuit } = draft;
  const partner = nextInSuperset(draft, current);
  if (partner !== null && partner !== current) return partner;
  const following = exercises.map((_, i) => (current + 1 + i) % exercises.length).filter((i) => i !== current && setsLeft(exercises[i]) > 0);
  if (!following.length) return null;
  const inRound = following.filter((i) => circuit || exercises[i].circuit);
  if (!(circuit || exercises[current].circuit) || !inRound.length) return following[0];
  // In a circuit, the round that is furthest behind comes first.
  const round = Math.min(...inRound.map((i) => doneSets(exercises[i])));
  return inRound.find((i) => doneSets(exercises[i]) === round) ?? following[0];
}

const inCircuit = ({ exercises }: Draft) => exercises.filter((e) => e.circuit);

/** A warm-up needs no longer rest than this, in seconds. */
const WARM_UP_REST = 60;

/** Rest after the set at this place of an exercise. The last one of a round is followed by a longer rest. */
export function restAfter(draft: Draft, current: number, index: number): number {
  const { circuit, rest, sets, superset } = draft.exercises[current];
  if (isWarmUp(sets[index])) return Math.min(rest, WARM_UP_REST);
  const following = sets.slice(index + 1).find((s) => !s.done);
  // A drop set follows right away.
  if (following?.type === 'drop') return 0;
  if (superset !== undefined) {
    const next = nextInSuperset(draft, current);
    // Without a rest until every exercise of the superset had its turn.
    return next !== null && next !== current && doneSets(draft.exercises[next]) < doneSets(draft.exercises[current]) ? 0 : rest;
  }
  const done = inCircuit(draft).map(doneSets);
  return circuit && rest && done.every((n) => n === done[0]) ? circuit.roundRest : rest;
}

/** Adds a round when all are done, for a circuit that runs against the clock. */
export const withNextRound = (draft: Draft): Draft =>
  (inCircuit(draft).some((e) => setsLeft(e) > 0) ? draft : { ...draft, exercises: draft.exercises.map((e) => (e.circuit ? { ...e, sets: [...e.sets, { done: false }] } : e)) });

/** Takes away a round that nobody started, when the time is over. */
export function withoutEmptyRound(draft: Draft): Draft {
  const empty = inCircuit(draft).every((e) => setsLeft(e) === 1 && doneSets(e) > 0);
  return empty ? { ...draft, exercises: draft.exercises.map((e) => (e.circuit ? { ...e, sets: e.sets.filter((s) => s.done) } : e)) } : draft;
}
