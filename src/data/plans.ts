import { lang, t, type Text } from '../i18n';
import { isNameOf } from '../i18n/workoutNames';
import { wordingOf } from '../i18n/wording';
import { activities } from './activities';
import type { ExerciseId } from './exercises';
import { functionalNames } from './functionalProgram';
import { readyNames } from './readyWorkouts';
import { splitWorkoutNames } from './splits';
import { SHOW_SWIMMING } from './swimming';

export type Place = 'home' | 'gym' | 'swim';
export type DaysPerWeek = 2 | 3 | 4 | 5 | 6;
/** Only Fitnes has weeks with more than 4 training days. */
export type FewDays = Exclude<DaysPerWeek, 5 | 6>;

export interface Workout {
  name: Text;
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

/** Classes and workouts of another sport, on top of the week. */
export const extraClassNames = { aerobics: 'Orë aerobie shtesë', hiit: 'Orë HIIT shtesë', functional: 'Stërvitje funksionale shtesë' } satisfies Record<string, Text>;

/** A workout that starts empty. The member adds the exercises. */
export const FREE_NAME: Text = 'Stërvitje e lirë';
const activityNames = activities.map((a) => a.name);

export const allWorkoutNames: Text[] = [
  ...Object.values(workouts).map((w) => w.name),
  'Orë aerobie', 'Orë Hi-Lo', 'Orë HIIT', 'Orë HIIT me kërcime', 'Ecje e shpejtë',
  'Stërvitje udhëtimi',
  ...functionalNames,
  ...splitWorkoutNames,
  ...readyNames,
  ...Object.values(extraClassNames),
  FREE_NAME,
  ...activityNames,
];

/** The name of a workout in the language of the page. Saved workouts keep the name of the language they were done in. */
export function workoutName(name: string): string {
  const text = allWorkoutNames.find((known) => isNameOf(known, name));
  return text ? t(text) : name;
}

/** Saved workouts are found again by their name in the code, also after it was changed in the admin panel. */
export const nameToSave = (name: string): string => allWorkoutNames.find((known) => wordingOf(known) === name) ?? name;

/** Done without equipment, in place of a planned workout. */
export const TRAVEL_NAME: Text = 'Stërvitje udhëtimi';
export const isTravel = (name: string) => isNameOf(TRAVEL_NAME, name);

/** Ready workouts, free ones, activities and classes on a rest day come on top of the week, so they never count as a planned day. */
export const isExtra = (name: string) => [...readyNames, ...Object.values(extraClassNames), FREE_NAME, ...activityNames].some((known) => isNameOf(known, name));

export type WorkoutId = keyof typeof workouts;

export const plans: Record<Place, Record<FewDays, WorkoutId[]>> = {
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

/** Weekdays with a workout, until the member chooses their own. 0 is Monday. */
export const trainingDays: Record<DaysPerWeek, number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 5],
  5: [0, 1, 3, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
};

export const weekdays = [t('E hënë'), t('E martë'), t('E mërkurë'), t('E enjte'), t('E premte'), t('E shtunë'), t('E diel')];

export const shortWeekdays = [t('Hë'), t('Ma'), t('Më'), t('En'), t('Pr'), t('Sh'), t('Di')];

/** Three letters each, for the calendar. */
export const calendarWeekdays = weekdays.map((name) => (lang === 'en' ? name.slice(0, 3) : name.slice(2, 5)));

const allPlaces = [
  { value: 'home', label: t('Shtëpi') },
  { value: 'gym', label: t('Palestër') },
  { value: 'swim', label: t('Palestër dhe not') },
] as const;
export const placeOptions = allPlaces.filter((p) => SHOW_SWIMMING || p.value !== 'swim');

export const fewDayOptions = [
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
] as const;

export const dayOptions = [
  ...fewDayOptions,
  { value: 5, label: '5' },
  { value: 6, label: '6' },
] as const;
