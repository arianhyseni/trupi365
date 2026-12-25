import { t } from '../i18n';

/** Muscles counted in the weekly overview. */
export const trackedMuscles = {
  gluteal: t('Vithet'),
  quadriceps: t('Kofsha përpara'),
  hamstring: t('Kofsha prapa'),
  calves: t('Pulpat'),
  chest: t('Gjoksi'),
  'upper-back': t('Shpina e sipërme'),
  'lower-back': t('Shpina e poshtme'),
  deltoids: t('Supet'),
  biceps: t('Bicepsi'),
  triceps: t('Tricepsi'),
  abs: t('Barku'),
} as const;

/** Muscles that are drawn and searchable, but not counted. */
const otherMuscles = {
  obliques: t('Barku anash'),
  adductors: t('Kofsha e brendshme'),
  trapezius: t('Trapezi'),
  forearm: t('Parakrahu'),
  neck: t('Qafa'),
  tibialis: t('Kërciri përpara'),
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
