import { lighter, programExercises, weightSteps, type ProgramExercise } from '../data/fitnessProgram';
import { musclesOf } from '../data/logging';
import type { Muscle } from '../data/muscles';
import { memberExercise } from '../data/memberExercises';
import { ownExtra } from '../data/ownExtras';
import { readyExtra } from '../data/readyWorkouts';
import type { WeightChange } from './progress';
import { mostWeight } from './training';
import { readUnit, toKg, toShown, type Unit } from './units';

const steps = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);

export type Tool = 'dumbbell' | 'barbell' | 'machine';

/** Weights that gyms and homes usually have, and how far one press of plus or minus goes. */
const tools = {
  kg: {
    dumbbell: { weights: [...steps(1, 10, 1), 12, 12.5, 14, 15, 16, 17.5, 18, 20, 22.5, 24, 25, 27.5, 28, 30, 32, 32.5, ...steps(35, 60, 2.5)], step: 0.5 },
    barbell: { weights: steps(20, 300, 5), step: 2.5 },
    machine: { weights: steps(5, 300, 5), step: 2.5 },
  },
  lb: {
    dumbbell: { weights: [2.5, 5, 8, 10, 12, 15, ...steps(20, 130, 5)], step: 1 },
    barbell: { weights: steps(45, 665, 10), step: 5 },
    machine: { weights: steps(10, 660, 10), step: 5 },
  },
} satisfies Record<Unit, Record<Tool, { weights: number[]; step: number }>>;

/** Weights in the unit of the member, like all numbers here that are not called kg. */
const weightsFor = (exerciseId: string) => tools[readUnit()][toolOf(exerciseId)];

export function toolOf(exerciseId: string): Tool {
  const exercise = (programExercises as Record<string, ProgramExercise>)[exerciseId];
  if (exercise?.barbell) return 'barbell';
  if (exerciseId === 'kettlebellSwing') return 'dumbbell';
  const own = memberExercise(exerciseId)?.tool ?? ownExtra(exerciseId)?.tool;
  if (own) return own;
  if (readyExtra(exerciseId)?.machine) return 'machine';
  // Loaded exercises that only a gym has are done on a machine or a cable.
  return exercise?.load === 'weight' && exercise.needs?.every((need) => need === 'gym') ? 'machine' : 'dumbbell';
}

export const weightStep = (exerciseId: string) => weightsFor(exerciseId).step;
export const lightestWeight = (exerciseId: string) => weightsFor(exerciseId).weights[0];

/** Weights to choose from, with the current one among them. A heavier current weight moves the choice up. */
export function weightChoices(exerciseId: string, current: number | null, count = 20): number[] {
  const { weights } = weightsFor(exerciseId);
  const all = current === null || weights.includes(current) ? weights : [...weights, current].sort((a, b) => a - b);
  const at = current === null ? 0 : all.indexOf(current);
  const start = Math.min(Math.max(0, at - count / 2), all.length - count);
  return all.slice(start, start + count);
}

/** One press of plus or minus. Null when that leaves no weight. */
export function stepWeight(exerciseId: string, current: number | null, direction: 1 | -1): number | null {
  const { weights, step } = weightsFor(exerciseId);
  if (current === null) return direction > 0 ? weights[0] : null;
  const next = current + direction * step;
  return next > 0 ? Math.min(next, mostWeight[readUnit()]) : null;
}

const legMuscles: Muscle[] = ['quadriceps', 'hamstring', 'gluteal', 'calves'];

/** Every weight that exists for an exercise, from the lightest one. */
function existingWeights(exerciseId: string): number[] {
  const { weights, step } = weightsFor(exerciseId);
  return toolOf(exerciseId) === 'dumbbell' ? weights : steps(weights[0], weights[weights.length - 1], step);
}
/** The heaviest one that is not above this weight. */
export const roundedDown = (exerciseId: string, weight: number): number | undefined => existingWeights(exerciseId).filter((w) => w <= weight).at(-1);

/** The same in kilograms. Null when even the lightest one is too heavy. */
export function existingKg(exerciseId: string, kg: number): number | null {
  // A little more, because pounds are rounded on the way.
  const found = roundedDown(exerciseId, toShown(kg) + 0.01);
  return found === undefined ? null : toKg(found);
}
/** A fixed step more, or the next weight that exists after it. */
export function raisedKg(exerciseId: string, kg: number, step: number): number {
  const wanted = toShown(kg) + toShown(step);
  return toKg(existingWeights(exerciseId).find((w) => w >= wanted - 0.01) ?? wanted);
}

/** The weight to use now, in kilograms and rounded to one that exists. Null when there is no lighter one. */
export function changedWeight(exerciseId: string, kg: number, change: WeightChange, beginner: boolean): number | null {
  const before = toShown(kg);
  const inKg = (weight: number | undefined) => (weight === undefined ? null : toKg(weight));
  if (change !== 'up') return inKg(roundedDown(exerciseId, before * lighter[change]));
  const main = musclesOf(exerciseId)?.main ?? [];
  const [least] = weightSteps[beginner ? 'beginner' : 'trained'][main.some((m) => legMuscles.includes(m)) ? 'legs' : 'upper'];
  // When no weight is that close, the next one that exists.
  const more = readUnit() === 'lb' ? least * 2 : least;
  return inKg(existingWeights(exerciseId).find((w) => w >= before + more));
}
