import type { Goal, Level } from '../account/options';
import { t, type Text } from '../i18n';
import { en } from '../i18n/en';
import type { ProgramExerciseId, Slot } from './fitnessProgram';
import type { DaysPerWeek } from './plans';

// Draft content. The trainer asked for all these splits on 26 December 2026 and still has to approve the workouts in them.
// "ab", "abc" and "upperLower" are the weeks approved on 24 December.

/** One workout of a split. */
export interface WorkoutPlan {
  name: Text;
  /** What it trains, the most important first. */
  slots: Slot[];
  /** Reps and rest of this goal, whatever the member's own goal is. Workouts with it need a name of their own. */
  dose?: Goal;
  /** The first exercise is always this one, for days built around one lift. */
  main?: ProgramExerciseId;
}

interface Split {
  name: string;
  info: string;
  /** The workouts for each number of training days. They take turns, so there can be fewer or more of them than days. */
  weeks: Partial<Record<DaysPerWeek, WorkoutPlan[]>>;
  /** The lowest level that gets it. Never from 65. Without it, everyone does. */
  from?: Exclude<Level, 'beginner'>;
  /** weights: a gym, or dumbbells at home. */
  needs?: 'gym' | 'weights';
  /** Shorter workouts don't fit it. */
  minutes?: 30 | 45;
  /** Every workout trains the whole body, so a rest day in between is better. */
  wholeBody?: true;
  /** Every second training day is for walking. */
  walking?: true;
  /** Only used when pain rules out the others. */
  hidden?: true;
}

// Workout C has one more than fits: when both arm exercises are possible, the balance exercise makes room.
const fullBody: WorkoutPlan[] = [
  { name: 'Trup i plotë A', slots: ['squat', 'push', 'pull', 'hold', 'glutes', 'calves'] },
  { name: 'Trup i plotë B', slots: ['hinge', 'push', 'pulldown', 'press', 'single', 'brace'] },
  { name: 'Trup i plotë C', slots: ['single', 'push', 'pull', 'balance', 'glutes', 'arms', 'triceps'] },
];

const upperLower: WorkoutPlan[] = [
  { name: 'Këmbë dhe bark A', slots: ['squat', 'glutes', 'hold', 'single', 'calves'] },
  { name: 'Trupi i sipërm A', slots: ['push', 'pull', 'press', 'rear', 'arms', 'brace'] },
  { name: 'Këmbë dhe bark B', slots: ['hinge', 'single', 'brace', 'squat', 'calves'] },
  { name: 'Trupi i sipërm B', slots: ['press', 'pulldown', 'push', 'rear', 'triceps', 'balance'] },
];

const everything: WorkoutPlan = { name: 'Trup i plotë', slots: ['squat', 'push', 'pull', 'hinge', 'press', 'hold'] };
const upper: WorkoutPlan = { name: 'Trupi i sipërm', slots: ['push', 'pull', 'press', 'pulldown', 'biceps', 'extension'] };
const lower: WorkoutPlan = { name: 'Këmbë dhe bark', slots: ['squat', 'hinge', 'single', 'calves', 'hold'] };

const push: WorkoutPlan = { name: 'Shtytje (Push)', slots: ['push', 'press', 'push', 'side', 'extension', 'fly'] };
const pull: WorkoutPlan = { name: 'Tërheqje (Pull)', slots: ['pulldown', 'pull', 'biceps', 'rearDelt', 'pull', 'biceps'] };
const legs: WorkoutPlan = { name: 'Këmbë', slots: ['squat', 'hinge', 'hams', 'quads', 'calves', 'hold'] };

const upperStrength: WorkoutPlan = { name: 'Trupi i sipërm, forcë', slots: ['push', 'pull', 'press', 'pulldown'], dose: 'strength' };
const legsStrength: WorkoutPlan = { name: 'Këmbë, forcë', slots: ['squat', 'hinge', 'calves', 'hold'], dose: 'strength' };
const legsMuscle: WorkoutPlan = { name: 'Këmbë, muskuj', slots: ['squat', 'glutes', 'hams', 'quads', 'calves', 'brace'], dose: 'muscle' };

const gluteDays: WorkoutPlan[] = [
  { name: 'Vithe dhe këmbë A', slots: ['glutes', 'squat', 'single', 'gluteSide', 'hold'] },
  { name: 'Trupi i sipërm A', slots: upperLower[1].slots },
  { name: 'Vithe dhe këmbë B', slots: ['hinge', 'glutes', 'gluteSide', 'calves', 'brace'] },
  { name: 'Trupi i sipërm B', slots: upperLower[3].slots },
  { name: 'Vithe dhe këmbë C', slots: ['single', 'glutes', 'gluteSide', 'hams', 'balance'] },
];

const movements: WorkoutPlan[] = [
  { name: 'Lëvizjet bazë A', slots: ['squat', 'push', 'pull', 'hinge', 'carry'] },
  { name: 'Lëvizjet bazë B', slots: ['hinge', 'press', 'pulldown', 'single', 'carry'] },
];

/** The numbers are those of the list the trainer chose from. "abc" was already on the site, beside that list. */
export const splits = {
  // 1
  same: { name: t('Trup i plotë, e njëjta stërvitje'), info: t('E njëjta stërvitje çdo herë, për gjithë trupin. Mësohet lehtë.'), weeks: { 2: [everything], 3: [everything] }, wholeBody: true },
  // 2
  ab: { name: t('Trup i plotë A/B'), info: t('Dy stërvitje për gjithë trupin, me radhë.'), weeks: { 2: fullBody.slice(0, 2), 3: fullBody.slice(0, 2) }, wholeBody: true },
  abc: { name: t('Trup i plotë A/B/C'), info: t('Tri stërvitje të ndryshme për gjithë trupin.'), weeks: { 3: fullBody }, wholeBody: true },
  fullFour: { name: t('Trup i plotë A/B/C'), info: t('Tri stërvitje të ndryshme për gjithë trupin.'), weeks: { 4: [...fullBody, fullBody[0]] }, wholeBody: true, hidden: true },
  // 3
  heavyLight: {
    name: t('E rëndë, e lehtë, mesatare'), info: t('Gjithë trupi çdo herë: një ditë e rëndë, një e lehtë dhe një mesatare.'), from: 'middle', needs: 'weights', minutes: 30, wholeBody: true,
    weeks: { 3: [
      { name: 'Trup i plotë, ditë e rëndë', slots: ['squat', 'push', 'pull', 'hold'], dose: 'strength' },
      { name: 'Trup i plotë, ditë e lehtë', slots: ['single', 'press', 'pulldown', 'glutes', 'calves', 'brace'], dose: 'weight' },
      { name: 'Trup i plotë, ditë mesatare', slots: ['hinge', 'push', 'pull', 'press', 'biceps', 'extension'], dose: 'muscle' },
    ] },
  },
  // 4
  pushPullLegs: { name: t('Shtytje, tërheqje, këmbë'), info: t('Gjoksi, supet dhe tricepsi një ditë, shpina dhe bicepsi tjetrën, pastaj këmbët. Çdo muskul një herë në javë.'), weeks: { 3: [push, pull, legs] }, from: 'middle', needs: 'weights', minutes: 30 },
  // 5
  upperLowerFull: { name: t('Sipër, poshtë, trup i plotë'), info: t('Një ditë trupi i sipërm, një ditë këmbët dhe një ditë gjithë trupi.'), weeks: { 3: [upperLower[1], upperLower[0], fullBody[1]] } },
  // 6
  upperLowerTurns: { name: t('Sipër dhe poshtë, me radhë'), info: t('Trupi i sipërm dhe këmbët me radhë. Një javë ka dy ditë këmbë, tjetra dy ditë trup të sipërm.'), weeks: { 3: upperLower } },
  // 7
  upperLower: { name: t('Trupi i sipërm dhe këmbët'), info: t('Dy ditë trupi i sipërm dhe dy ditë këmbët.'), weeks: { 4: upperLower } },
  // 8
  strengthMuscle: {
    name: t('Forcë dhe muskuj'), info: t('Dy ditë të rënda për forcë dhe dy ditë me më shumë përsëritje për muskuj.'), from: 'middle', needs: 'gym', minutes: 45,
    weeks: { 4: [upperStrength, legsStrength, { name: 'Trupi i sipërm, muskuj', slots: ['push', 'pulldown', 'pull', 'side', 'biceps', 'extension'], dose: 'muscle' }, legsMuscle] },
  },
  // 9
  pushPull: {
    name: t('Shtytje dhe tërheqje'), info: t('Dy ditë shtytje dhe dy ditë tërheqje. Këmbët ndahen mes tyre.'), from: 'middle', needs: 'weights', minutes: 30,
    weeks: { 4: [
      { name: 'Shtytje dhe këmbë A', slots: ['squat', 'push', 'press', 'quads', 'extension', 'calves'] },
      { name: 'Tërheqje dhe këmbë A', slots: ['hinge', 'pulldown', 'pull', 'hams', 'biceps', 'hold'] },
      { name: 'Shtytje dhe këmbë B', slots: ['push', 'single', 'press', 'side', 'extension', 'calves'] },
      { name: 'Tërheqje dhe këmbë B', slots: ['pull', 'glutes', 'pulldown', 'rearDelt', 'biceps', 'brace'] },
    ] },
  },
  // 10
  frontBack: {
    name: t('Para dhe prapa'), info: t('Një ditë pjesa e përparme e trupit, tjetrën pjesa e pasme. Secila dy herë në javë.'), from: 'middle', needs: 'weights', minutes: 30,
    weeks: { 4: [
      { name: 'Pjesa e përparme A', slots: ['squat', 'push', 'press', 'quads', 'biceps', 'hold'] },
      { name: 'Pjesa e pasme A', slots: ['hinge', 'pulldown', 'pull', 'hams', 'extension', 'calves'] },
      { name: 'Pjesa e përparme B', slots: ['push', 'single', 'press', 'fly', 'biceps', 'brace'] },
      { name: 'Pjesa e pasme B', slots: ['pull', 'glutes', 'pulldown', 'rearDelt', 'extension', 'calves'] },
    ] },
  },
  // 11
  fourParts: {
    name: t('Katër pjesë të trupit'), info: t('Gjoks dhe triceps, shpinë dhe biceps, këmbë, supe. Çdo muskul kryesisht një herë në javë.'), from: 'middle', needs: 'gym', minutes: 30,
    weeks: { 4: [
      { name: 'Gjoks dhe triceps', slots: ['push', 'push', 'fly', 'extension', 'extension'] },
      { name: 'Shpinë dhe biceps', slots: ['pulldown', 'pull', 'pull', 'biceps', 'biceps'] },
      legs,
      { name: 'Supe dhe bark', slots: ['press', 'shoulders', 'side', 'rearDelt', 'hold', 'brace'] },
    ] },
  },
  // 12
  pairs: {
    name: t('Gjoks me shpinë, supe me krahë'), info: t('Gjoks dhe shpinë, këmbë, supe dhe krahë, pastaj një ditë gjithë trupi.'), from: 'middle', needs: 'gym', minutes: 30,
    weeks: { 4: [
      { name: 'Gjoks dhe shpinë', slots: ['push', 'pulldown', 'push', 'pull', 'fly'] },
      legs,
      { name: 'Supe dhe krahë', slots: ['press', 'side', 'biceps', 'extension', 'rearDelt', 'biceps'] },
      everything,
    ] },
  },
  // 13
  mainLift: {
    name: t('Një ushtrim kryesor në ditë'), info: t('Çdo ditë ka një ushtrim të rëndë me peshë: ulje, shtytje gjoksi, ngritje nga toka ose shtytje mbi kokë.'), from: 'advanced', needs: 'gym', minutes: 45,
    weeks: { 4: [
      { name: 'Dita e uljes', slots: ['squat', 'hams', 'quads', 'hold', 'calves'], dose: 'strength', main: 'barbellSquat' },
      { name: 'Dita e shtytjes së gjoksit', slots: ['push', 'pull', 'fly', 'extension', 'biceps'], dose: 'strength', main: 'bench' },
      { name: 'Dita e ngritjes nga toka', slots: ['hinge', 'single', 'hams', 'brace', 'calves'], dose: 'strength', main: 'deadlift' },
      { name: 'Dita e shtytjes mbi kokë', slots: ['press', 'pulldown', 'side', 'extension', 'rearDelt'], dose: 'strength', main: 'overheadPress' },
    ] },
  },
  // 14
  glutes: {
    name: t('Fokus te vithet dhe këmbët'), info: t('Më shumë punë për vithet dhe këmbët, pa e harruar trupin e sipërm.'),
    weeks: { 3: [gluteDays[0], gluteDays[1], gluteDays[2]], 4: gluteDays.slice(0, 4), 5: gluteDays },
  },
  // 15
  oneMuscle: {
    name: t('Një muskul në ditë'), info: t('Gjoks, shpinë, këmbë, supe dhe krahë, secili në ditën e vet. Çdo muskul një herë në javë.'), from: 'advanced', needs: 'gym', minutes: 30,
    weeks: { 5: [
      { name: 'Gjoks', slots: ['push', 'push', 'fly', 'push', 'hold'] },
      { name: 'Shpinë', slots: ['pulldown', 'pull', 'pulldown', 'pull', 'brace'] },
      legs,
      { name: 'Supe', slots: ['press', 'shoulders', 'side', 'rearDelt', 'balance'] },
      { name: 'Krahë', slots: ['biceps', 'extension', 'biceps', 'extension'] },
    ] },
  },
  // 16
  fiveDays: { name: t('Sipër, poshtë, shtytje, tërheqje, këmbë'), info: t('Dy ditë për gjithë trupin, pastaj tri ditë të ndara. Çdo muskul dy herë në javë.'), weeks: { 5: [upper, lower, push, pull, legs] }, from: 'middle', needs: 'weights', minutes: 30 },
  // 17
  strengthMuscleFive: {
    name: t('Dy ditë forcë, tri ditë muskuj'), info: t('Dy ditë të rënda për forcë, pastaj tri ditë me më shumë përsëritje për muskuj.'), from: 'advanced', needs: 'gym', minutes: 45,
    weeks: { 5: [
      upperStrength, legsStrength,
      { name: 'Shpinë dhe supe, muskuj', slots: ['pull', 'press', 'pulldown', 'side', 'rearDelt'], dose: 'muscle' },
      legsMuscle,
      { name: 'Gjoks dhe krahë, muskuj', slots: ['push', 'push', 'fly', 'biceps', 'extension'], dose: 'muscle' },
    ] },
  },
  // 18
  pushPullLegsTwice: {
    name: t('Shtytje, tërheqje, këmbë, dy herë'), info: t('Tri stërvitjet përsëriten dy herë. Çdo muskul dy herë në javë.'), from: 'middle', needs: 'weights', minutes: 30,
    weeks: { 6: [
      { ...push, name: 'Shtytje (Push) A' }, { ...pull, name: 'Tërheqje (Pull) A' }, { ...legs, name: 'Këmbë A' },
      { name: 'Shtytje (Push) B', slots: ['press', 'push', 'fly', 'side', 'extension', 'extension'] },
      { name: 'Tërheqje (Pull) B', slots: ['pull', 'pulldown', 'rearDelt', 'biceps', 'biceps', 'brace'] },
      { name: 'Këmbë B', slots: ['single', 'glutes', 'hams', 'quads', 'calves', 'brace'] },
    ] },
  },
  // 19
  arnold: {
    name: t('Ndarja Arnold'), info: t('Gjoks dhe shpinë, supe dhe krahë, këmbë. Secila dy herë në javë.'), from: 'advanced', needs: 'gym', minutes: 30,
    weeks: { 6: [
      { name: 'Gjoks dhe shpinë A', slots: ['push', 'pulldown', 'pull', 'fly', 'hold'] },
      { name: 'Supe dhe krahë A', slots: ['press', 'side', 'biceps', 'extension', 'rearDelt'] },
      { ...legs, name: 'Këmbë A' },
      { name: 'Gjoks dhe shpinë B', slots: ['pull', 'push', 'pulldown', 'push', 'brace'] },
      { name: 'Supe dhe krahë B', slots: ['shoulders', 'rearDelt', 'extension', 'biceps', 'side'] },
      { name: 'Këmbë B', slots: ['single', 'glutes', 'hams', 'quads', 'calves', 'brace'] },
    ] },
  },
  // 20
  upperLowerThrice: { name: t('Sipër dhe poshtë, tri herë'), info: t('Tri ditë këmbët dhe tri ditë trupi i sipërm, me radhë.'), weeks: { 6: upperLower }, from: 'middle' },
  // 21
  strengthWalking: {
    name: t('Forcë dhe ecje, me radhë'), info: t('Një ditë forcë për gjithë trupin, tjetrën ecje e shpejtë. E mirë edhe për fillestarë.'), walking: true,
    weeks: { 3: fullBody.slice(0, 2), 4: fullBody.slice(0, 2), 5: fullBody, 6: fullBody },
  },
  // 22
  movements: { name: t('Lëvizjet bazë'), info: t('Çdo herë: ulje, përkulje, shtytje, tërheqje dhe mbajtje peshe.'), weeks: { 2: movements, 3: movements, 4: movements }, wholeBody: true },
} satisfies Record<string, Split>;

export type SplitId = keyof typeof splits;
export const splitOf = (id: SplitId): Split => splits[id];
export const isSplit = (id: string | null | undefined): id is SplitId => typeof id === 'string' && Object.hasOwn(splits, id);

/** What the site suggests for each number of days. The next one is used when an answer or pain rules out the one before. */
export const suggestions: Record<DaysPerWeek, SplitId[]> = {
  2: ['ab'],
  3: ['abc'],
  4: ['upperLower', 'fullFour'],
  5: ['fiveDays', 'strengthWalking'],
  6: ['pushPullLegsTwice', 'strengthWalking'],
};

/** Days with a strength workout. The others are for walking. */
export const strengthDays = (id: SplitId, days: DaysPerWeek) => (splitOf(id).walking ? Math.ceil(days / 2) : days);

const allWorkouts = Object.values(splits as Record<string, Split>).flatMap(({ weeks }) => Object.values(weeks).flat());
export const splitWorkoutNames = [...new Set(allWorkouts.map((w) => w.name))];

/** The goal whose reps and weights a workout uses, by its name in either language. Undefined when it follows the member's own goal. */
export const doseOf = (name: string): Goal | undefined => allWorkouts.find((w) => w.dose && (w.name === name || en[w.name] === name))?.dose;
