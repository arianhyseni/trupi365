import type { SavedHealth } from '../account/options';
import { SHORT_REST, bodyReps, gentleReps, holdSeconds, lightReps, perSideReps, programExercises, seniorRest, weightDoses, type Load, type ProgramExercise } from '../data/fitnessProgram';
import { readyExtras, readyMinutes, type ReadyExerciseId } from '../data/readyWorkouts';
import { amountText, secondsFor, type ProgramItem } from './program';

type Dose = Pick<ProgramItem, 'amount' | 'unit' | 'perSide' | 'loaded' | 'rest'>;

/** The reps and rest of the general fitness goal. From 65, everyone rests longer, as in the personal programs. */
export function readyDose(id: ReadyExerciseId, senior: boolean): Dose {
  const { load, perSide = false }: { load: Load; perSide?: boolean } = id in readyExtras ? readyExtras[id as keyof typeof readyExtras] : (programExercises[id as keyof typeof programExercises] as ProgramExercise);
  const loaded = load === 'weight';
  const rest = senior ? (loaded ? seniorRest.weight : seniorRest.other) : loaded ? weightDoses.fitness.rest : SHORT_REST;
  if (load === 'hold') return { amount: [holdSeconds.middle], unit: 'seconds', perSide, loaded, rest };
  const amount = load === 'light' ? lightReps : perSide ? perSideReps : senior ? gentleReps : loaded ? weightDoses.fitness.reps : bodyReps.middle;
  return { amount, unit: 'reps', perSide, loaded, rest };
}

const asItem = (dose: Dose, sets: number): ProgramItem => ({ id: 'plank', slot: 'hold', ...dose, sets });

export const readyAmount = (dose: Dose) => amountText(asItem(dose, 1));

/** The whole workout in minutes, with warm-up and cool-down. */
export const readyLength = (doses: Dose[], sets: number) =>
  Math.round(readyMinutes.warmUp + readyMinutes.coolDown + doses.reduce((sum, dose) => sum + secondsFor(asItem(dose, sets)), 0) / 60);

/** Ready workouts do not adapt, so members with pain, a pregnancy, a recent birth or an open question for the doctor get a warning instead. */
export const mayUseReady = (health: SavedHealth | null) =>
  !health || !(health.pregnancy || health.recent_birth || health.needs_doctor || health.sore_areas.length);
