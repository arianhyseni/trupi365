import type { Load, ProgramExercise } from './fitnessProgram';
import { bigMuscles } from './fitnessProgram';
import type { LogKind } from './logging';
import type { Muscle } from './muscles';

/** An exercise that a member added. Only they see it. */
export interface MemberExercise {
  /** "mine-" and a random part, so it never meets an exercise of the library. */
  id: string;
  name: string;
  kind: Extract<LogKind, 'weight' | 'reps' | 'time'>;
  /** Decides which weights there are to choose from. Null without a weight. */
  tool: 'barbell' | 'dumbbell' | 'machine' | null;
  per_side: boolean;
  main: Muscle[];
  helping: Muscle[];
  /** Taken out of the list. Programs and workouts that have it keep it. */
  hidden: boolean;
}

export const MOST_MAIN = 3;
export const MOST_HELPING = 5;
export const newExerciseId = () => `mine-${crypto.randomUUID()}`;

// Everything that asks for an exercise by its id also has to find these, so they are kept here once they are loaded.
let all = new Map<string, MemberExercise>();

export const setMemberExercises = (exercises: MemberExercise[]) => { all = new Map(exercises.map((e) => [e.id, e])); };
export const memberExercise = (id: string): MemberExercise | undefined => all.get(id);
/** The ones to choose from, by name. */
export const memberExercises = (): MemberExercise[] => [...all.values()].filter((e) => !e.hidden).sort((a, b) => a.name.localeCompare(b.name));

/** The kind of exercise, for its repetitions and rest: weights for big muscles count as heavy. */
export function memberLoad({ kind, main, per_side }: MemberExercise): Pick<ProgramExercise, 'load' | 'perSide'> {
  const load: Load = kind === 'time' ? 'hold' : kind === 'reps' ? 'body' : main.some((m) => bigMuscles.includes(m)) ? 'weight' : 'light';
  return { load, perSide: per_side };
}
