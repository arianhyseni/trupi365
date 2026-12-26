import type { Goal, Profile, SavedHealth } from '../account/options';
import { TRAVEL_NAME, isTravel } from '../data/plans';
import { doseOf } from '../data/splits';
import { addDays } from './date';
import { HIIT } from './aerobics';
import { buildFitnessProgram, type Program, type ProgramWorkout } from './program';
import type { Training } from './progress';
import type { SavedWorkout } from './training';

// The trainer approved these rules on 25 December 2026. Ask before changing them.
// The readable version is the section "Travel" in https://claude.ai/artifact/WSyqiPpyhChx7LK83iybV4, and it has to say the same.

export const travelMinutes = [10, 20] as const;
export type TravelMinutes = (typeof travelMinutes)[number];
/** Classes need no equipment, so they only get shorter. */
export const TRAVEL_CLASS = 10;

/** The member's own answers, but without equipment and with less time. */
export const travelling = (profile: Profile, minutes: TravelMinutes) => ({ ...profile, place: 'home' as const, equipment: [], days_per_week: 2 as const, split: null, minutes, travel: true as const });

/** A whole-body workout from the Fitnes rules. Two of them take turns. */
export function travelWorkout(profile: Profile, health: SavedHealth | null, training: Training, minutes: TravelMinutes): { status: 'ready'; workout: ProgramWorkout } | Exclude<Program, { status: 'ready' }> {
  const program = buildFitnessProgram(travelling(profile, minutes), health, training);
  if (program.status !== 'ready') return program;
  const done = training.workouts.filter((w) => isTravel(w.name)).length;
  return { status: 'ready', workout: { ...program.workouts[done % program.workouts.length], name: TRAVEL_NAME } };
}

/** HIIT needs 48 hours between two classes, so not after one yesterday or today. */
export const mayDoHiit = ({ today, workouts }: Training) =>
  !workouts.some((w) => w.performed_on > addDays(today, -2) && w.performed_on <= today && w.exercises.some((e) => e.id === HIIT));

/**
 * Past results that can be compared with the workout `name`: with weights at home or in the gym, without them while travelling.
 * Heavy, light and medium days each keep their own weights. Other workouts use the member's own `goal`.
 */
export function comparable(workouts: SavedWorkout[], name: string, goal?: Goal): SavedWorkout[] {
  const travel = isTravel(name);
  const dose = doseOf(name);
  const sameDose = (other: string) => doseOf(other) === dose || (doseOf(other) ?? goal) === (dose ?? goal);
  return workouts.map((w) => ({
    ...w, exercises: w.exercises.filter((e) => (travel ? e.sets.every((s) => s.kg === undefined) : e.kind !== 'weight' || (!isTravel(w.name) && sameDose(w.name)))),
  }));
}
