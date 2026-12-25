/** Muscles counted in the weekly overview. */
export const trackedMuscles = {
  gluteal: 'Vithet',
  quadriceps: 'Kofsha përpara',
  hamstring: 'Kofsha prapa',
  calves: 'Pulpat',
  chest: 'Gjoksi',
  'upper-back': 'Shpina e sipërme',
  'lower-back': 'Shpina e poshtme',
  deltoids: 'Supet',
  biceps: 'Bicepsi',
  triceps: 'Tricepsi',
  abs: 'Barku',
} as const;

/** Muscles that are drawn and searchable, but not counted. */
const otherMuscles = {
  obliques: 'Barku anash',
  adductors: 'Kofsha e brendshme',
  trapezius: 'Trapezi',
  forearm: 'Parakrahu',
  neck: 'Qafa',
  tibialis: 'Kërciri përpara',
} as const;

export const muscleNames = { ...trackedMuscles, ...otherMuscles };

export type TrackedMuscle = keyof typeof trackedMuscles;
export type Muscle = keyof typeof muscleNames;

/** How hard each muscle works, from 0 to 1. */
export type MuscleLevels = Partial<Record<Muscle, number>>;
export type Sex = 'f' | 'm';

/** Main muscles in full color, helping muscles lighter. */
export function levelsOf({ main, helping }: { main: Muscle[]; helping: Muscle[] }): MuscleLevels {
  const levels: MuscleLevels = {};
  for (const m of helping) levels[m] = 0.35;
  for (const m of main) levels[m] = 1;
  return levels;
}
