import type { Equipment, Goal, Level, Minutes, SoreArea } from '../account/options';
import { exercises, type Exercise } from './exercises';
import type { Muscle } from './muscles';
import type { DaysPerWeek } from './plans';

// The trainer approved these rules, names and exercises on 24 December 2026, and the triceps on 25 December. Ask before changing them.
// The readable version is https://claude.ai/artifact/7SoLoNkZE1CDrumMxQr93V, and it has to say the same.

export type Range = readonly [number, number];

/** What an exercise trains. A workout is a list of these, the most important first. */
export type Slot = 'squat' | 'hinge' | 'glutes' | 'single' | 'calves' | 'push' | 'press' | 'pull' | 'pulldown' | 'rear' | 'arms' | 'triceps' | 'hold' | 'brace' | 'balance';

/** weight: loaded. body: own weight. light: small muscles. hold: counted in seconds. */
export type Load = 'weight' | 'body' | 'light' | 'hold';

export interface ProgramExercise {
  name: string;
  english: string;
  /** The exercise page, for exercises that are also in the library. */
  slug?: string;
  /** Each set counts as one full set. */
  main: Muscle[];
  /** Each set counts as half a set. */
  helping: Muscle[];
  load: Load;
  /** Any one of these is enough. Without it, no equipment is needed. */
  needs?: (Equipment | 'gym')[];
  /** The lowest level that gets it. Without it, everyone does. */
  from?: Exclude<Level, 'beginner'>;
  /** Left out for members with pain in one of these areas. */
  avoid: SoreArea[];
  perSide?: boolean;
  /** Heavy barbell lifts are kept out of circuits, where the rest is short. */
  barbell?: boolean;
  /** For exercises where the member cannot choose the weight. */
  reps?: Range;
}

const known = ({ name, english, slug, main, helping }: Exercise) => ({ name, english, slug, main, helping });

export const programExercises = {
  barbellSquat: { ...known(exercises.squat), load: 'weight', needs: ['gym'], from: 'middle', avoid: ['knees', 'hips', 'ankles', 'back', 'neck', 'shoulders', 'wrists'], barbell: true },
  gobletSquat: { ...known(exercises.goblet), load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['knees', 'hips', 'ankles', 'back', 'wrists'] },
  legPress: { name: 'Shtytje me këmbë në aparat (leg press)', english: 'Leg press', main: ['quadriceps', 'gluteal'], helping: ['adductors'], load: 'weight', needs: ['gym'], avoid: ['knees', 'hips', 'ankles', 'back'] },
  pauseSquat: { name: 'Ulje pa peshë, me ndalesë', english: 'Pause squat', main: ['quadriceps', 'gluteal'], helping: ['abs'], load: 'body', from: 'middle', avoid: ['knees', 'hips', 'ankles'] },
  chairSquat: { name: 'Ulje deri te karrigia', english: 'Chair squat', main: ['quadriceps', 'gluteal'], helping: [], load: 'body', needs: ['chair'], avoid: ['knees', 'hips'] },
  bodySquat: { name: 'Ulje pa peshë', english: 'Bodyweight squat', main: ['quadriceps', 'gluteal'], helping: [], load: 'body', avoid: ['knees', 'hips', 'ankles'] },
  deadlift: { ...known(exercises.dead), load: 'weight', needs: ['gym'], from: 'advanced', avoid: ['back', 'hips', 'knees', 'neck', 'wrists'], barbell: true },
  rdl: { ...known(exercises.rdl), load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['back', 'hips', 'neck', 'wrists'] },
  hipThrust: { name: 'Ngritje e vitheve me shtangë (hip thrust)', english: 'Hip thrust', main: ['gluteal'], helping: ['hamstring'], load: 'weight', needs: ['gym'], from: 'middle', avoid: ['back', 'hips', 'neck'], barbell: true },
  singleBridge: { name: 'Ngritje e vitheve me një këmbë', english: 'Single-leg glute bridge', main: ['gluteal'], helping: ['hamstring', 'abs'], load: 'body', from: 'middle', avoid: ['back', 'hips', 'knees', 'neck'], perSide: true },
  bridge: { ...known(exercises.bridge), load: 'light', avoid: ['neck'] },
  splitSquat: { name: 'Ulje me një këmbë prapa në karrige ose stol', english: 'Bulgarian split squat', main: ['quadriceps', 'gluteal'], helping: ['hamstring'], load: 'body', needs: ['gym', 'chair'], from: 'middle', avoid: ['knees', 'hips', 'ankles'], perSide: true },
  lunge: { ...known(exercises.lunge), load: 'body', avoid: ['knees', 'hips', 'ankles'], perSide: true },
  sideLeg: { name: 'Ngritje anash e këmbës, shtrirë', english: 'Side-lying leg raise', main: ['gluteal'], helping: [], load: 'light', avoid: ['hips'], perSide: true },
  calfRaise: { ...known(exercises.calf), load: 'light', avoid: ['ankles'] },
  bench: { ...known(exercises.bench), load: 'weight', needs: ['gym'], from: 'middle', avoid: ['shoulders', 'wrists', 'neck'], barbell: true },
  chestMachine: { name: 'Shtytje gjoksi në aparat', english: 'Chest press machine', main: ['chest'], helping: ['triceps', 'deltoids'], load: 'weight', needs: ['gym'], avoid: ['shoulders'] },
  floorPress: { name: 'Shtytje me dorëza, shtrirë në dysheme', english: 'Dumbbell floor press', main: ['chest'], helping: ['triceps', 'deltoids'], load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['shoulders', 'neck'] },
  pushUp: { ...known(exercises.push), load: 'body', from: 'middle', avoid: ['shoulders', 'wrists', 'neck', 'back'] },
  kneePushUp: { name: 'Pompa në gjunjë', english: 'Knee push-up', main: ['chest'], helping: ['triceps', 'deltoids'], load: 'body', avoid: ['shoulders', 'wrists', 'neck', 'knees'] },
  wallPushUp: { name: 'Pompa në mur', english: 'Wall push-up', main: ['chest'], helping: ['triceps', 'deltoids'], load: 'body', avoid: ['shoulders', 'wrists'] },
  overheadPress: { ...known(exercises.press), load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['shoulders', 'neck', 'back'] },
  bandPress: { name: 'Shtytje mbi kokë me shirit', english: 'Band overhead press', main: ['deltoids'], helping: ['triceps'], load: 'light', needs: ['bands'], avoid: ['shoulders', 'neck', 'back'] },
  pullUp: { ...known(exercises.pullup), load: 'weight', reps: [5, 8], needs: ['gym'], from: 'advanced', avoid: ['shoulders', 'neck', 'wrists'] },
  latPulldown: { name: 'Tërheqje poshtë në kabllo (lat pulldown)', english: 'Lat pulldown', main: ['upper-back'], helping: ['biceps'], load: 'weight', needs: ['gym'], avoid: ['shoulders', 'neck'] },
  barbellRow: { ...known(exercises.row), load: 'weight', needs: ['gym'], from: 'middle', avoid: ['back', 'neck', 'wrists'], barbell: true },
  cableRow: { name: 'Tërheqje ulur në kabllo', english: 'Seated cable row', main: ['upper-back'], helping: ['biceps', 'trapezius'], load: 'weight', needs: ['gym'], avoid: [] },
  dumbbellRow: { name: 'Tërheqje me një dorë, me dorëz', english: 'One-arm dumbbell row', main: ['upper-back'], helping: ['biceps', 'trapezius'], load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['back', 'neck', 'wrists'], perSide: true },
  bandRow: { ...known(exercises.brow), load: 'light', needs: ['bands'], avoid: [] },
  bandApart: { ...known(exercises.apart), load: 'light', needs: ['bands'], avoid: ['shoulders'] },
  proneRaise: { name: 'Ngritje e krahëve, shtrirë në bark', english: 'Prone Y raise', main: ['upper-back'], helping: ['deltoids', 'trapezius'], load: 'light', avoid: ['shoulders', 'neck', 'back'] },
  curl: { ...known(exercises.curl), load: 'light', needs: ['gym', 'dumbbells'], avoid: ['wrists'] },
  triceps: { ...known(exercises.tri), load: 'light', needs: ['gym'], avoid: ['wrists'] },
  plank: { ...known(exercises.plank), load: 'hold', avoid: ['shoulders', 'back', 'neck'] },
  sidePlank: { name: 'Dërrasa anash', english: 'Side plank', main: ['obliques', 'abs'], helping: ['deltoids'], load: 'hold', from: 'middle', avoid: ['shoulders', 'neck', 'back'], perSide: true },
  deadBug: { name: 'Krah e këmbë të kundërta, shtrirë (dead bug)', english: 'Dead bug', main: ['abs'], helping: ['obliques'], load: 'body', avoid: ['neck'], perSide: true },
  birdDog: { name: 'Krah e këmbë të kundërta, në gjunjë (bird dog)', english: 'Bird dog', main: ['abs', 'lower-back'], helping: ['gluteal'], load: 'body', avoid: ['wrists', 'knees'], perSide: true },
} satisfies Record<string, ProgramExercise>;

export type ProgramExerciseId = keyof typeof programExercises;

const pulls: ProgramExerciseId[] = ['barbellRow', 'cableRow', 'dumbbellRow', 'bandRow', 'bandApart', 'proneRaise'];
const pushes: ProgramExerciseId[] = ['bench', 'chestMachine', 'floorPress', 'pushUp', 'kneePushUp', 'wallPushUp'];
const trunk: ProgramExerciseId[] = ['plank', 'deadBug', 'birdDog'];

/** The exercises for each slot, best first. The member gets the first one that fits them. */
export const slotChoices: Record<Slot, ProgramExerciseId[]> = {
  squat: ['barbellSquat', 'gobletSquat', 'legPress', 'pauseSquat', 'chairSquat', 'bodySquat'],
  hinge: ['deadlift', 'rdl', 'singleBridge', 'bridge'],
  // Keeps heavy lifts from the floor to one or two days a week.
  glutes: ['hipThrust', 'singleBridge', 'bridge'],
  single: ['splitSquat', 'lunge', 'sideLeg'],
  calves: ['calfRaise'],
  push: pushes,
  // Someone without weights or bands gets a second kind of push-up instead.
  press: ['overheadPress', 'bandPress', ...pushes],
  pull: pulls,
  pulldown: ['pullUp', 'latPulldown', ...pulls.filter((id) => id !== 'barbellRow')],
  rear: ['bandApart', 'proneRaise'],
  arms: ['curl', 'triceps'],
  triceps: ['triceps', 'curl'],
  hold: trunk,
  brace: ['deadBug', 'birdDog', 'plank'],
  balance: ['sidePlank', 'birdDog', 'deadBug'],
};

interface WorkoutPlan { name: string; slots: Slot[] }

// Workout C has one more than fits: when both arm exercises are possible, the balance exercise makes room.
const fullBody: WorkoutPlan[] = [
  { name: 'Trup i plotë A', slots: ['squat', 'push', 'pull', 'hold', 'glutes', 'calves'] },
  { name: 'Trup i plotë B', slots: ['hinge', 'press', 'pulldown', 'single', 'brace', 'rear'] },
  { name: 'Trup i plotë C', slots: ['single', 'push', 'pull', 'balance', 'glutes', 'arms', 'triceps'] },
];

const upperLower: WorkoutPlan[] = [
  { name: 'Këmbë dhe bark A', slots: ['squat', 'glutes', 'hold', 'single', 'calves'] },
  { name: 'Trupi i sipërm A', slots: ['push', 'pull', 'press', 'rear', 'arms', 'brace'] },
  { name: 'Këmbë dhe bark B', slots: ['hinge', 'single', 'brace', 'squat', 'calves'] },
  { name: 'Trupi i sipërm B', slots: ['press', 'pulldown', 'push', 'rear', 'triceps', 'balance'] },
];

/** The weeks to try, best first. The next one is used when pain leaves a workout too short. */
export const workoutPlans: Record<DaysPerWeek, WorkoutPlan[][]> = {
  2: [fullBody.slice(0, 2)],
  3: [fullBody],
  4: [upperLower, [...fullBody, fullBody[0]]],
};

/** Repetitions and rest for loaded exercises. A beginner gets the beginner row, whatever the goal. */
export const weightDoses: Record<'beginner' | Goal, { reps: Range; rest: number }> = {
  beginner: { reps: [10, 12], rest: 60 },
  fitness: { reps: [10, 12], rest: 60 },
  weight: { reps: [12, 15], rest: 45 },
  strength: { reps: [5, 6], rest: 120 },
  muscle: { reps: [8, 12], rest: 90 },
  swim: { reps: [10, 12], rest: 60 },
};

export const bodyReps: Record<Level, Range> = { beginner: [8, 12], middle: [10, 12], advanced: [12, 15] };
export const perSideReps: Range = [8, 10];
export const lightReps: Range = [12, 15];
export const holdSeconds: Record<Level, number> = { beginner: 20, middle: 30, advanced: 45 };

/** Heavy sets need a long rest, so in a circuit the strength goal uses these instead. */
export const circuitStrengthReps: Range = [8, 10];

/** Everyone starts from `usual`. Time left over adds sets, up to `most`. */
export const setsByLevel: Record<Level, { usual: number; most: number }> = {
  beginner: { usual: 2, most: 3 },
  middle: { usual: 3, most: 4 },
  advanced: { usual: 3, most: 4 },
};
export const FEWEST_SETS = 2;

/** Rest for everything that is not loaded. */
export const SHORT_REST = 45;
/** Workouts up to this long go round in a circuit, with a short rest after each exercise. */
export const CIRCUIT_MINUTES = 20;
export const CIRCUIT_REST = 20;

export const warmUpMinutes: Record<Minutes, number> = { 10: 2, 20: 3, 30: 4, 45: 5 };
export const coolDownMinutes: Record<Minutes, number> = { 10: 0, 20: 1, 30: 2, 45: 3 };

export const MIN_EXERCISES = 3;
export const MAX_EXERCISES = 6;
