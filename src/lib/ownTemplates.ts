import type { SavedHealth } from '../account/options';
import { mayAdd, meantFor, missingEquipment, type OwnDay, type OwnExercise } from './ownProgram';
import type { OwnPlan } from './ownPlan';
import { maxOf } from './ownRules';
import type { Stage } from './program';
import { existingKg } from './weights';

/** Whether every one of these exercises suits the member's health, level and equipment. */
export const suitsAll = (ids: string[], stage: Stage, health: SavedHealth | null) =>
  ids.every((id) => mayAdd(id, stage, health) && !meantFor(id, stage) && !missingEquipment(id, stage));

/** What a program is built from before the member saves it. */
export interface Template {
  name: string;
  days: OwnDay[];
  plan: OwnPlan | null;
}

/** The first weight as a part of the known maximum, and what it is without one. Never less than the empty bar. */
const START = 0.6;
const BAR = 20;
const starts: Record<string, number> = { barbellSquat: BAR, bench: BAR, barbellOverheadPress: BAR, barbellRow: 30, deadlift: 40, trapBarDeadlift: 40 };
/** Kilograms after every workout with all repetitions. */
const STEP = 2.5;
const PULL_STEP = 5;
const REST = 180;

/** Two workouts in turns, three times a week: five sets of five, always with a little more weight. Null when the lifts don't suit the member. */
export function fiveByFive(stage: Stage, health: SavedHealth | null, maxes: Record<string, number>): Template | null {
  // The lift from the floor with the straight bar is only for the last level.
  const pull = stage.level === 'advanced' ? 'deadlift' : 'trapBarDeadlift';
  if (stage.careful || !suitsAll(['barbellSquat', 'bench', 'barbellRow', 'barbellOverheadPress', pull], stage, health)) return null;
  const lift = (id: string, sets = 5, step = STEP): OwnExercise => {
    const max = maxOf(id, maxes, stage.training);
    const start = Math.max(starts[id], (max && existingKg(id, max.kg * START)) ?? 0);
    return { id, sets, amount: [5, 5], rest: REST, rule: { kind: 'linear', step, start } };
  };
  const a = { name: '5×5 A', exercises: [lift('barbellSquat'), lift('bench'), lift('barbellRow')] };
  const b = { name: '5×5 B', exercises: [lift('barbellSquat'), lift('barbellOverheadPress'), lift(pull, 1, PULL_STEP)] };
  return { name: '5×5', days: [{ day: 0, ...a }, { day: 2, ...b }, { day: 4, ...a }], plan: { phases: [], turns: true } };
}
