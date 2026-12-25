import type { SavedHealth } from '../account/options';
import { SHORT_REST, bodyReps, gentleReps, holdSeconds, lightReps, perSideReps, programExercises, seniorRest, weightDoses, type Load, type ProgramExercise, type ProgramExerciseId } from '../data/fitnessProgram';
import { programLogging } from '../data/logging';
import { readyExtra, readyMinutes, readySets, type ReadyExerciseId } from '../data/readyWorkouts';
import { amountText, secondsFor, type ProgramItem, type Stage } from './program';
import type { ExercisePlan } from './training';

export type ReadyDose = Pick<ProgramItem, 'amount' | 'unit' | 'perSide' | 'loaded' | 'rest'>;
type Who = Pick<Stage, 'level' | 'senior' | 'gentle'>;

/** Nothing is known about a visitor, so the page explains what beginners do differently. */
export const VISITOR: Who = { level: 'middle', senior: false, gentle: false };

/** The reps and rest of the general fitness goal, with the same rules for age and level as in the personal programs. */
export function readyDose(id: ReadyExerciseId, { level, senior, gentle }: Who): ReadyDose {
  const { load, perSide = false }: { load: Load; perSide?: boolean } = readyExtra(id) ?? (programExercises[id as ProgramExerciseId] as ProgramExercise);
  const loaded = load === 'weight';
  const rest = senior ? (loaded ? seniorRest.weight : seniorRest.other) : loaded ? weightDoses.fitness.rest : SHORT_REST;
  const dose = { perSide, loaded, rest };
  if (load === 'hold') return { ...dose, amount: [holdSeconds[level]], unit: 'seconds' };
  return { ...dose, amount: repsFor(), unit: 'reps' };

  function repsFor() {
    if (load === 'light') return lightReps;
    if (senior || (loaded && gentle)) return perSide && !loaded ? perSideReps : gentleReps;
    if (perSide) return perSideReps;
    return loaded ? weightDoses.fitness.reps : bodyReps[level];
  }
}

const asItem = (dose: ReadyDose, sets: number): ProgramItem => ({ id: 'plank', slot: 'hold', ...dose, sets });

export const readyAmount = (dose: ReadyDose) => amountText(asItem(dose, 1));

export const setsFor = ({ level }: Who) => (level === 'beginner' ? readySets.beginner : readySets.trained);

/** How the exercise is trained and written down. */
export function readyPlan(id: ReadyExerciseId, name: string, dose: ReadyDose, sets: number): ExercisePlan {
  const { amount, unit, perSide, rest } = dose;
  const extra = readyExtra(id);
  return {
    id, name, sets, perSide, rest,
    ...(extra ? { kind: extra.kind, optionalWeight: false } : programLogging(id as ProgramExerciseId)),
    target: readyAmount(dose),
    range: amount.length === 2 ? amount : undefined,
    preset: amount.length === 1 ? { [unit]: amount[0] } : {},
  };
}

/** The whole workout in minutes, with warm-up and cool-down. */
export const readyLength = (doses: ReadyDose[], sets: number) =>
  Math.round(readyMinutes.warmUp + readyMinutes.coolDown + doses.reduce((sum, dose) => sum + secondsFor(asItem(dose, sets)), 0) / 60);

/** Ready workouts do not leave out exercises, so members with pain, a pregnancy, a recent birth or an open question for the doctor get a warning instead. */
export const mayUseReady = (health: SavedHealth | null) =>
  !health || !(health.pregnancy || health.recent_birth || health.needs_doctor || health.sore_areas.length);
