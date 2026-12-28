import type { Slot } from '../data/fitnessProgram';
import type { Sex } from '../data/muscles';
import type { DaysPerWeek, Place } from '../data/plans';
import type { SplitId } from '../data/splits';
import type { PushStart } from '../data/startTest';
import { SHOW_SWIMMING } from '../data/swimming';
import { t } from '../i18n';

// Draft names. The sports still need the trainer's approval.
const allSports = [
  { value: 'fitness', label: t('Fitnes') },
  { value: 'aerobics', label: t('Aerobi') },
  { value: 'hiit', label: 'HIIT' },
  // CrossFit is a registered trademark, so members see a general name.
  { value: 'crossfit', label: t('Stërvitje funksionale') },
  { value: 'swimming', label: t('Not') },
  { value: 'other', label: t('Tjetër') },
] as const;
export const sports = allSports.filter((s) => SHOW_SWIMMING || s.value !== 'swimming');

/** Members with another sport get the Fitnes program too. The trainer approved it in December 2026. */
export const hasFitnessProgram = (sport: Sport | null) => sport === 'fitness' || sport === 'other';

const allGoals = [
  { value: 'fitness', label: t('Të jem në formë') },
  { value: 'weight', label: t('Të bie në peshë') },
  { value: 'strength', label: t('Të bëhem më i fortë ose më e fortë') },
  { value: 'muscle', label: t('Të shtoj muskuj') },
  { value: 'swim', label: t('Të notoj më mirë') },
] as const;
export const goals = allGoals.filter((g) => SHOW_SWIMMING || g.value !== 'swim');

export const levels = [
  { value: 'beginner', label: t('Fillestar') },
  { value: 'middle', label: t('Mesatar') },
  { value: 'advanced', label: t('I avancuar') },
] as const;

export const equipmentOptions = [
  { value: 'chair', label: t('Karrige') },
  { value: 'bands', label: t('Shirita elastikë') },
  { value: 'dumbbells', label: t('Pesha dore') },
] as const;

export const minuteOptions = [
  { value: 10, label: '10' },
  { value: 20, label: '20' },
  { value: 30, label: '30' },
  { value: 45, label: '45' },
] as const;

// Draft content. The health questions still need the trainer's approval.
export const healthQuestions = [
  { key: 'heart_condition', text: t('A ke sëmundje të zemrës, tension të lartë, diabet ose sëmundje të veshkave?') },
  { key: 'chest_pain', text: t('A ndien dhimbje në gjoks, në qetësi ose kur lodhesh?') },
  { key: 'dizziness', text: t('A ke pasur marramendje ose humbje të vetëdijes gjatë vitit të fundit?') },
  { key: 'joint_problem', text: t('A ke problem me kocka, nyja ose shpinë që mund të keqësohet nga stërvitja?') },
  { key: 'heart_medicine', text: t('A merr ilaçe për zemrën ose për tensionin?') },
  { key: 'pregnancy', text: t('A je shtatzënë?'), onlyWomen: true },
  { key: 'recent_birth', text: t('A ke lindur gjatë 12 muajve të fundit?'), onlyWomen: true },
  { key: 'other_reason', text: t('A ka ndonjë arsye tjetër pse nuk duhet të stërvitesh pa pyetur mjekun?') },
] as const satisfies readonly { key: string; text: string; onlyWomen?: true }[];

/** Goes up when the questions change, so members with older answers are asked again. */
export const HEALTH_VERSION = 2;

export const soreAreas = [
  { value: 'neck', label: t('Qafa') },
  { value: 'shoulders', label: t('Supet') },
  { value: 'wrists', label: t('Kyçet e duarve') },
  { value: 'back', label: t('Shpina') },
  { value: 'hips', label: t('Ijet') },
  { value: 'knees', label: t('Gjunjët') },
  { value: 'ankles', label: t('Kyçet e këmbëve') },
] as const;

export type Sport = (typeof sports)[number]['value'];
export type Goal = (typeof goals)[number]['value'];
export type Level = (typeof levels)[number]['value'];
export type Equipment = (typeof equipmentOptions)[number]['value'];
export type Minutes = (typeof minuteOptions)[number]['value'];
export type HealthQuestion = (typeof healthQuestions)[number]['key'];
export type SoreArea = (typeof soreAreas)[number]['value'];

/**
 * A change the member made to the program of the site. It is kept by its place and not by its exercise, so the rest of the program goes on changing.
 * `workout` is the name of the workout in the code, or 'aerobics' for the floor part of a class.
 */
export type ProgramEdit =
  /** The place is the kind of exercise and the how manieth of that kind in the workout, from 0. Without `to`, the exercise is taken out. */
  | { workout: string; at: [Slot, number]; from: string; to: string | null }
  | { workout: string; add: string };

export interface Profile {
  /** Given by the database, different for everyone. It decides which of the equally good exercises the member gets. */
  member_number: number;
  first_name: string;
  /** The chosen picture, from data/avatars.ts. Empty while the first letter of the name stands there. */
  avatar: string | null;
  sex: Sex;
  /** Empty for members who joined before this was asked. */
  birth_year: number | null;
  /** Height and weight are optional. Together they decide whether cardio is low-impact. */
  height_cm: number | null;
  weight_kg: number | null;
  /** Empty for members who joined before sports were offered. */
  sport: Sport | null;
  goal: Goal;
  target_date: string | null;
  /** What the member wants to weigh. Only used with the goal to lose weight. */
  target_weight_kg: number | null;
  level: Level;
  /** Regular training in the last 3 months. Empty for members who joined before this was asked. */
  trained_lately: boolean | null;
  /** The database sets this when `trained_lately` changes. The first weeks count from here. */
  program_from: string;
  place: Place;
  equipment: Equipment[];
  days_per_week: DaysPerWeek;
  /** Chosen weekdays from Monday (0), one for each of `days_per_week`. Empty while the member keeps the suggested ones. */
  training_days: number[] | null;
  /** How the workouts are split over the week, from data/splits.ts. Empty while the member keeps the suggested one. Only for Fitnes. */
  split: SplitId | null;
  minutes: Minutes;
  /** The class or workouts with jumps, for sports and members that may have them. */
  jumps: boolean;
  /** What the member changed in the program of the site. */
  program_edits: ProgramEdit[];
  /** The kind of push-up the program starts with, from the optional test. Empty for members who did not do it. */
  push_start: PushStart | null;
}

/** What the member fills in. The database adds the rest. */
export type ProfileAnswers = Omit<Profile, 'member_number' | 'program_from'>;

/** What stays filled in when a member starts the questions again. */
export type Person = Pick<ProfileAnswers, 'first_name' | 'avatar' | 'sex' | 'birth_year' | 'height_cm' | 'weight_kg'>;

export type HealthAnswers = Record<Exclude<HealthQuestion, 'recent_birth'>, boolean> & {
  /** Empty when it was not asked. */
  recent_birth: boolean | null;
  questions_version: number;
  sore_areas: SoreArea[];
};
export type SavedHealth = HealthAnswers & {
  needs_doctor: boolean;
  /** The member says a doctor agreed. The database clears it when a health answer changes. */
  doctor_agreed: boolean;
  doctor_agreed_on: string | null;
};

/** Reads a sport from outside the forms, such as the address or the sign-up data. */
export function toSport(value: unknown): Sport | null {
  return sports.find((s) => s.value === value)?.value ?? null;
}

/** What a visitor chose on the first page, for the address of the next one. */
export const choicesQuery = (sport: Sport, age: number | null): string => `sporti=${sport}${age === null ? '' : `&mosha=${age}`}`;

export function labelOf<T>(options: readonly { value: T; label: string }[], value: T): string {
  return options.find((o) => o.value === value)?.label ?? '';
}
