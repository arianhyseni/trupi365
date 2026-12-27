import { lighter, programExercises, weightSteps, type ProgramExercise } from '../data/fitnessProgram';
import { musclesOf } from '../data/logging';
import type { Muscle } from '../data/muscles';
import { ownExtra } from '../data/ownExtras';
import { readyExtra } from '../data/readyWorkouts';
import type { WeightChange } from './progress';

const steps = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);

/** Weights that gyms and homes usually have, and how far one press of plus or minus goes. */
const tools = {
  dumbbell: { weights: [...steps(1, 10, 1), 12, 12.5, 14, 15, 16, 17.5, 18, 20, 22.5, 24, 25, 27.5, 28, 30, 32, 32.5, ...steps(35, 60, 2.5)], step: 0.5 },
  barbell: { weights: steps(20, 300, 5), step: 2.5 },
  machine: { weights: steps(5, 300, 5), step: 2.5 },
};

export function toolOf(exerciseId: string): keyof typeof tools {
  const exercise = (programExercises as Record<string, ProgramExercise>)[exerciseId];
  if (exercise?.barbell) return 'barbell';
  if (exerciseId === 'kettlebellSwing') return 'dumbbell';
  const own = ownExtra(exerciseId)?.tool;
  if (own) return own;
  if (readyExtra(exerciseId)?.machine) return 'machine';
  // Loaded exercises that only a gym has are done on a machine or a cable.
  return exercise?.load === 'weight' && exercise.needs?.every((need) => need === 'gym') ? 'machine' : 'dumbbell';
}

export const weightStep = (exerciseId: string) => tools[toolOf(exerciseId)].step;
export const lightestWeight = (exerciseId: string) => tools[toolOf(exerciseId)].weights[0];

/** Weights to choose from, with the current one among them. A heavier current weight moves the choice up. */
export function weightChoices(exerciseId: string, current: number | null, count = 20): number[] {
  const { weights } = tools[toolOf(exerciseId)];
  const all = current === null || weights.includes(current) ? weights : [...weights, current].sort((a, b) => a - b);
  const at = current === null ? 0 : all.indexOf(current);
  const start = Math.min(Math.max(0, at - count / 2), all.length - count);
  return all.slice(start, start + count);
}

/** One press of plus or minus. Null when that leaves no weight. */
export function stepWeight(exerciseId: string, current: number | null, direction: 1 | -1): number | null {
  const { weights, step } = tools[toolOf(exerciseId)];
  if (current === null) return direction > 0 ? weights[0] : null;
  const next = current + direction * step;
  return next > 0 ? Math.min(next, 999) : null;
}

const legMuscles: Muscle[] = ['quadriceps', 'hamstring', 'gluteal', 'calves'];

/** The weight to use now, rounded to one that exists. Null when there is no lighter one. */
export function changedWeight(exerciseId: string, kg: number, change: WeightChange, beginner: boolean): number | null {
  const tool = toolOf(exerciseId);
  const { weights, step } = tools[tool];
  const all = tool === 'dumbbell' ? weights : steps(weights[0], weights[weights.length - 1], step);
  if (change !== 'up') return all.filter((w) => w <= kg * lighter[change]).at(-1) ?? null;
  const main = musclesOf(exerciseId)?.main ?? [];
  const [least] = weightSteps[beginner ? 'beginner' : 'trained'][main.some((m) => legMuscles.includes(m)) ? 'legs' : 'upper'];
  // When no weight is that close, the next one that exists.
  return all.find((w) => w >= kg + least) ?? null;
}
