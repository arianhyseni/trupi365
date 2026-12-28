import { isClock, parseField, type DraftExercise, type Field } from './training';
import { readUnit } from './units';
import { lightestWeight, weightStep } from './weights';

/** How the measuring tape of one field is divided. */
export interface TapeScale {
  step: number;
  min: number;
  max: number;
  /** Every how many marks there is a long one with a number. */
  long: number;
  /** Where the tape stands before anything was chosen. */
  start: number;
  /** The planned amount, colored on the tape. */
  goal?: [number, number];
}

/** The numbers of a target such as "8–12", "10" or "40 s". */
export function goalOf({ range, target }: Pick<DraftExercise, 'range' | 'target'>): [number, number] | undefined {
  if (range) return [range[0], range[1]];
  const match = /^(\d+)(?:–(\d+))?/.exec(target);
  return match ? [Number(match[1]), Number(match[2] ?? match[1])] : undefined;
}

export function tapeScale(exercise: DraftExercise, field: Field): TapeScale {
  const { id, kind, optionalWeight } = exercise;
  if (field === 'kg') {
    const step = weightStep(id);
    return { step, min: optionalWeight ? 0 : step, max: readUnit() === 'lb' ? 1100 : 500, long: step === 1 ? 5 : 4, start: optionalWeight ? 0 : lightestWeight(id) };
  }
  if (field === 'meters') return { step: 25, min: 25, max: 5000, long: 4, start: 100, goal: goalOf(exercise) };
  if (kind === 'clock') return { step: 30, min: 30, max: 5400, long: 10, start: 600 };
  // Only the meters of a swim are planned.
  if (kind === 'distance') return { step: 5, min: 5, max: 3600, long: 6, start: 60 };
  const goal = goalOf(exercise);
  return field === 'seconds'
    ? { step: 5, min: 5, max: 600, long: 6, start: goal?.[0] ?? 30, goal }
    : { step: 1, min: 1, max: 100, long: 5, start: goal?.[0] ?? 10, goal };
}

/** The value at a place on the tape, counted in marks from zero. */
export function valueAt({ step, min, max }: TapeScale, place: number): number {
  return Math.min(max, Math.max(min, Math.round(place) * step));
}

/**
 * What stands on the tape. The planned amount is there from the start, its lowest number when there are two,
 * but never a weight or a time that nobody chose.
 */
export function withGoal(exercise: DraftExercise, field: Field, shown: string): string {
  if (shown || field === 'kg' || isClock(exercise.kind, field)) return shown;
  const goal = tapeScale(exercise, field).goal;
  return goal && parseField(exercise.kind, field, String(goal[0])) ? String(goal[0]) : shown;
}
