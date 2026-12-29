import { activityOf } from './activities';
import { exercises, type ExerciseId } from './exercises';
import { programExercises, type ProgramExercise, type ProgramExerciseId } from './fitnessProgram';
import { memberExercise } from './memberExercises';
import { moreExercises } from './moreExercises';
import type { Muscle } from './muscles';

/** What is written down for a set. time: seconds. clock: minutes and seconds. */
export type LogKind = 'weight' | 'reps' | 'time' | 'clock' | 'distance';

/** Small-muscle exercises done with a weight that the member chooses. */
const lightWithWeight: ProgramExerciseId[] = [
  'curl', 'triceps', 'hammerCurl', 'cableCurl', 'preacherCurl', 'ropePushdown', 'overheadTricepsExtension', 'skullCrusher',
  'hipAbductionMachine', 'cableGluteKickback', 'seatedCalfRaise', 'dumbbellLateralRaise',
  'pecDeck', 'dumbbellFly', 'cableLateralRaise', 'reversePecDeck', 'bentOverRearDeltFly', 'facePull', 'dumbbellTricepsKickback', 'legExtension', 'seatedLegCurl', 'lyingLegCurl',
];

/** Exercises that work without a weight, but can be made harder with one. */
const optionalWeight: ProgramExerciseId[] = [
  'lunge', 'forwardLunge', 'walkingLunge', 'stepUp', 'splitSquat', 'calfRaise', 'singleLegCalfRaise', 'pullUp', 'chinUp', 'neutralGripPullUp',
];

export function programLogging(id: ProgramExerciseId): { kind: LogKind; optionalWeight: boolean } {
  const { load } = programExercises[id];
  if (load === 'hold') return { kind: 'time', optionalWeight: false };
  if (optionalWeight.includes(id)) return { kind: 'weight', optionalWeight: true };
  return { kind: load === 'weight' || lightWithWeight.includes(id) ? 'weight' : 'reps', optionalWeight: false };
}

const bySlug = new Map((Object.entries(programExercises) as [ProgramExerciseId, ProgramExercise][]).map(([id, e]) => [e.slug, id]));

/** The same exercise has one id in the program and in the library, so its results are found again. */
export const libraryId = (id: ExerciseId): string => programIdOf(id) ?? id;
export const programIdOf = (id: ExerciseId): ProgramExerciseId | undefined => bySlug.get(exercises[id].slug);

/** The muscles of a saved exercise. Undefined when the exercise no longer exists. */
export function musclesOf(id: string): { main: Muscle[]; helping: Muscle[] } | undefined {
  type Muscles = Record<string, { main: Muscle[]; helping: Muscle[] }>;
  const activity = activityOf(id);
  if (activity?.noMuscles) return { main: [], helping: [] };
  const like = activity?.like;
  if (like) return musclesOf(like);
  return memberExercise(id) ?? (programExercises as Record<string, ProgramExercise>)[id] ?? (exercises as Muscles)[id] ?? (moreExercises as Muscles)[id];
}
