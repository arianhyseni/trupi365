import type { ExerciseId } from './exercises';

export type Place = 'home' | 'gym' | 'swim';
export type DaysPerWeek = 2 | 3 | 4;

export interface Workout {
  name: string;
  exercises: ExerciseId[];
}

// Draft content. The weekly plans still need the trainer's approval.
export const workouts = {
  homeLegs: { name: 'Këmbë dhe bark', exercises: ['goblet', 'bridge', 'lunge', 'plank'] },
  homeUpper: { name: 'Trupi i sipërm', exercises: ['push', 'brow', 'press', 'apart'] },
  homeHiit: { name: 'HIIT pa kërcime', exercises: ['march', 'thrust', 'taps', 'side'] },
  homeFull: { name: 'Trup i plotë', exercises: ['rdl', 'push', 'brow', 'calf'] },
  gymPush: { name: 'Shtytje (Push)', exercises: ['bench', 'press', 'incline', 'tri'] },
  gymPull: { name: 'Tërheqje (Pull)', exercises: ['pullup', 'row', 'apart', 'curl'] },
  gymLegs: { name: 'Këmbë', exercises: ['squat', 'rdl', 'lunge', 'calf'] },
  gymFullA: { name: 'Trup i plotë A', exercises: ['dead', 'incline', 'row', 'raise'] },
  gymFullB: { name: 'Trup i plotë B', exercises: ['squat', 'bench', 'pullup', 'plank'] },
  swim: { name: 'Not', exercises: ['free', 'backs', 'kick', 'easy'] },
} satisfies Record<string, Workout>;

export type WorkoutId = keyof typeof workouts;

export const plans: Record<Place, Record<DaysPerWeek, WorkoutId[]>> = {
  home: {
    2: ['homeLegs', 'homeUpper'],
    3: ['homeLegs', 'homeUpper', 'homeHiit'],
    4: ['homeLegs', 'homeUpper', 'homeHiit', 'homeFull'],
  },
  gym: {
    2: ['gymFullA', 'gymFullB'],
    3: ['gymPush', 'gymPull', 'gymLegs'],
    4: ['gymPush', 'gymPull', 'gymLegs', 'gymFullA'],
  },
  swim: {
    2: ['gymFullA', 'swim'],
    3: ['gymFullA', 'swim', 'gymFullB'],
    4: ['gymFullA', 'swim', 'gymFullB', 'swim'],
  },
};

/** Weekdays with a workout. 0 is Monday. */
export const trainingDays: Record<DaysPerWeek, number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 5],
};

export const weekdays = ['E hënë', 'E martë', 'E mërkurë', 'E enjte', 'E premte', 'E shtunë', 'E diel'];

export const shortWeekdays = ['Hë', 'Ma', 'Më', 'En', 'Pr', 'Sh', 'Di'];

export const placeOptions = [
  { value: 'home', label: 'Shtëpi' },
  { value: 'gym', label: 'Palestër' },
  { value: 'swim', label: 'Palestër dhe not' },
] as const;

export const dayOptions = [
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
] as const;
