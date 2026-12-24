import { trackedMuscles, type Muscle, type MuscleLevels, type TrackedMuscle } from '../data/muscles';

/** Fewer weekly sets than this counts as a forgotten muscle. */
export const LOW_SETS = 4;

/** An exercise as it stands in a workout. Swimming has 0 sets. */
export interface WorkoutSets {
  sets: number;
  main: Muscle[];
  helping: Muscle[];
}

type Totals = Partial<Record<Muscle, number>>;

/** Sets per muscle: one per set for main muscles, half for helping muscles. */
export function setsPerMuscle(items: WorkoutSets[]): Totals {
  const totals: Totals = {};
  for (const exercise of items) {
    if (exercise.sets === 0) continue;
    for (const m of exercise.main) totals[m] = (totals[m] ?? 0) + exercise.sets;
    for (const m of exercise.helping) totals[m] = (totals[m] ?? 0) + exercise.sets / 2;
  }
  return totals;
}

/** How strongly to color each muscle. `fullSets` is the number of sets that gives full color. */
export function muscleLevels(items: WorkoutSets[], fullSets: number): MuscleLevels {
  const levels: MuscleLevels = {};
  const raise = (m: Muscle, value: number) => {
    if (value > 0) levels[m] = Math.min(1, Math.max(0.12, value, levels[m] ?? 0));
  };
  const totals = setsPerMuscle(items);
  for (const m of Object.keys(totals) as Muscle[]) raise(m, (totals[m] ?? 0) / fullSets);
  // Swimming has no sets, so it gets a fixed medium color.
  for (const exercise of items) {
    if (exercise.sets > 0) continue;
    exercise.main.forEach((m) => raise(m, 0.45));
    exercise.helping.forEach((m) => raise(m, 0.225));
  }
  return levels;
}

export function weeklyOverview(items: WorkoutSets[]) {
  const totals = setsPerMuscle(items);
  return (Object.keys(trackedMuscles) as TrackedMuscle[])
    .map((id) => ({ id, name: trackedMuscles[id], sets: totals[id] ?? 0 }))
    .sort((a, b) => b.sets - a.sets);
}
