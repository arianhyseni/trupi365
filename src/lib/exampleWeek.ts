import type { Level } from '../account/options';
import type { DaysPerWeek } from '../data/plans';
import type { SplitId } from '../data/splits';
import { buildFitnessProgram, splitChoices } from './program';
import { fitnessWeek, type WeekWorkout } from './week';

export const EXAMPLE_MINUTES = 45 as const;

/** A few ways to split the week, as different from each other as possible. The suggested one for a beginner comes first. */
const shown: Record<DaysPerWeek, SplitId[]> = {
  2: ['ab', 'movements'],
  3: ['abc', 'upperLowerFull', 'pushPullLegs', 'glutes'],
  4: ['upperLower', 'glutes', 'pushPull', 'fourParts'],
  5: ['strengthWalking', 'fiveDays', 'glutes', 'oneMuscle'],
  6: ['strengthWalking', 'upperLowerThrice', 'pushPullLegsTwice', 'arnold'],
};

const levelOrder: Level[] = ['beginner', 'middle', 'advanced'];

export interface ExampleSplit {
  id: SplitId;
  /** The lowest level that can choose it, so the example is always a program that such a member really gets. */
  level: Level;
}

const example = (age: number, days: DaysPerWeek, level: Level, today: string) => ({
  member_number: 1, birth_year: Number(today.slice(0, 4)) - age, goal: 'fitness' as const, level, trained_lately: level !== 'beginner', program_from: today,
  place: 'gym' as const, equipment: [], days_per_week: days, minutes: EXAMPLE_MINUTES, split: null as SplitId | null, push_start: null,
});

/** The splits the first page shows for this age and number of days. */
export function exampleSplits(age: number, days: DaysPerWeek, today: string): ExampleSplit[] {
  const choices = levelOrder.map((level) => splitChoices(example(age, days, level, today), null, { today, workouts: [] }));
  return shown[days].flatMap((id) => {
    const at = choices.findIndex((ids) => ids.includes(id));
    return at < 0 ? [] : [{ id, level: levelOrder[at] }];
  });
}

/** The week of someone who chose this split, made with the same rules as those of members. */
export function exampleWeek(age: number, days: DaysPerWeek, { id, level }: ExampleSplit, today: string): WeekWorkout[] {
  const program = buildFitnessProgram({ ...example(age, days, level, today), split: id }, null, { today, workouts: [] });
  return program.status === 'ready' ? fitnessWeek(program.workouts, days) : [];
}
