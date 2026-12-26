import type { Level, Minutes } from '../account/options';
import type { Text } from '../i18n';
import type { ProgramExerciseId, Range, Slot } from './fitnessProgram';

// The trainer approved these rules on 26 December 2026. Ask before changing them.
// The readable version is the section "Stërvitje funksionale" in https://claude.ai/artifact/WSyqiPpyhChx7LK83iybV4, and it has to say the same.

export const functionalNames = ['Funksionale A', 'Funksionale B', 'Funksionale C'] satisfies Text[];

/** Minutes of each part. The strength part comes first, and short workouts have none. */
export const functionalParts: Record<Minutes, { warmUp: number; strength: number; circuit: number; coolDown: number }> = {
  10: { warmUp: 2, strength: 0, circuit: 7, coolDown: 1 },
  20: { warmUp: 3, strength: 0, circuit: 15, coolDown: 2 },
  30: { warmUp: 5, strength: 6, circuit: 15, coolDown: 4 },
  45: { warmUp: 5, strength: 16, circuit: 18, coolDown: 6 },
};

/** The big exercises of each workout. With 30 minutes there is only time for the first. */
export const strengthSlots: Slot[][] = [['squat', 'push'], ['hinge', 'pull'], ['press', 'glutes']];
export const LONG_STRENGTH = 10;
/** Too small for the strength part, though it counts as equal in Fitnes. */
export const notBig: ProgramExerciseId[] = ['dumbbellLateralRaise', 'cableLateralRaise'];

/** From 65, the core line of the round is an exercise that trains balance. */
export const seniorCore: ProgramExerciseId = 'birdDog';

/** One exercise from each line, so one part of the body rests while another works. */
export const roundSlots: Slot[] = ['roundSquat', 'roundPush', 'roundHinge', 'roundPull', 'roundMove', 'roundCore'];
/** The 10 minute workouts have four lines each. */
export const shortRoundSlots: Slot[][] = [
  ['roundSquat', 'roundPush', 'roundPull', 'roundCore'],
  ['roundHinge', 'roundPush', 'roundPull', 'roundMove'],
  ['roundSquat', 'roundPush', 'roundHinge', 'roundCore'],
];

export const roundReps: Range = [8, 12];
/** Seconds of rest after each exercise of a round. From 65, everyone rests fully. */
export const roundRests: Record<Level | 'senior', number> = { beginner: 30, middle: 20, advanced: 15, senior: 60 };
/** Seconds of rest between two rounds. */
export const ROUND_REST = 60;
export const MOST_ROUNDS = 4;
export const FIRST_ROUNDS = 2;
