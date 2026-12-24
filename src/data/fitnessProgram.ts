import type { Equipment, Goal, Level, Minutes, SoreArea } from '../account/options';
import { exercises } from './exercises';
import type { DaysPerWeek } from './plans';

// Draft content. Every rule and name in this file still needs the trainer's approval.

export type Range = readonly [number, number];

/** What an exercise trains. A workout is a list of these, the most important first. */
export type Slot = 'squat' | 'hinge' | 'glutes' | 'single' | 'calves' | 'push' | 'press' | 'pull' | 'pulldown' | 'rear' | 'arms' | 'hold' | 'brace' | 'balance';

/** weight: loaded. body: own weight. light: small muscles. hold: counted in seconds. */
export type Load = 'weight' | 'body' | 'light' | 'hold';

export interface ProgramExercise {
  name: string;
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

export const programExercises = {
  barbellSquat: { name: exercises.squat.name, load: 'weight', needs: ['gym'], from: 'middle', avoid: ['knees', 'hips', 'ankles', 'back', 'neck', 'shoulders', 'wrists'], barbell: true },
  gobletSquat: { name: exercises.goblet.name, load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['knees', 'hips', 'ankles', 'back', 'wrists'] },
  legPress: { name: 'Shtytje me këmbë në aparat (leg press)', load: 'weight', needs: ['gym'], avoid: ['knees', 'hips', 'ankles', 'back'] },
  pauseSquat: { name: 'Ulje pa peshë, me ndalesë', load: 'body', from: 'middle', avoid: ['knees', 'hips', 'ankles'] },
  chairSquat: { name: 'Ulje deri te karrigia', load: 'body', needs: ['chair'], avoid: ['knees', 'hips'] },
  bodySquat: { name: 'Ulje pa peshë', load: 'body', avoid: ['knees', 'hips', 'ankles'] },
  deadlift: { name: exercises.dead.name, load: 'weight', needs: ['gym'], from: 'advanced', avoid: ['back', 'hips', 'knees', 'neck', 'wrists'], barbell: true },
  rdl: { name: exercises.rdl.name, load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['back', 'hips', 'neck', 'wrists'] },
  hipThrust: { name: 'Ngritje e vitheve me shtangë (hip thrust)', load: 'weight', needs: ['gym'], from: 'middle', avoid: ['back', 'hips', 'neck'], barbell: true },
  singleBridge: { name: 'Ngritje e vitheve me një këmbë', load: 'body', from: 'middle', avoid: ['back', 'hips', 'knees', 'neck'], perSide: true },
  bridge: { name: exercises.bridge.name, load: 'light', avoid: ['neck'] },
  splitSquat: { name: 'Ulje me një këmbë prapa në karrige ose stol', load: 'body', needs: ['gym', 'chair'], from: 'middle', avoid: ['knees', 'hips', 'ankles'], perSide: true },
  lunge: { name: exercises.lunge.name, load: 'body', avoid: ['knees', 'hips', 'ankles'], perSide: true },
  sideLeg: { name: 'Ngritje anash e këmbës, shtrirë', load: 'light', avoid: ['hips'], perSide: true },
  calfRaise: { name: exercises.calf.name, load: 'light', avoid: ['ankles'] },
  bench: { name: exercises.bench.name, load: 'weight', needs: ['gym'], from: 'middle', avoid: ['shoulders', 'wrists', 'neck'], barbell: true },
  chestMachine: { name: 'Shtytje gjoksi në aparat', load: 'weight', needs: ['gym'], avoid: ['shoulders'] },
  floorPress: { name: 'Shtytje me dorëza, shtrirë në dysheme', load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['shoulders', 'neck'] },
  pushUp: { name: exercises.push.name, load: 'body', from: 'middle', avoid: ['shoulders', 'wrists', 'neck', 'back'] },
  kneePushUp: { name: 'Pompa në gjunjë', load: 'body', avoid: ['shoulders', 'wrists', 'neck', 'knees'] },
  wallPushUp: { name: 'Pompa në mur', load: 'body', avoid: ['shoulders', 'wrists'] },
  overheadPress: { name: exercises.press.name, load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['shoulders', 'neck', 'back'] },
  bandPress: { name: 'Shtytje mbi kokë me shirit', load: 'light', needs: ['bands'], avoid: ['shoulders', 'neck', 'back'] },
  pullUp: { name: exercises.pullup.name, load: 'weight', reps: [5, 8], needs: ['gym'], from: 'advanced', avoid: ['shoulders', 'neck', 'wrists'] },
  latPulldown: { name: 'Tërheqje poshtë në kabllo (lat pulldown)', load: 'weight', needs: ['gym'], avoid: ['shoulders', 'neck'] },
  barbellRow: { name: exercises.row.name, load: 'weight', needs: ['gym'], from: 'middle', avoid: ['back', 'neck', 'wrists'], barbell: true },
  cableRow: { name: 'Tërheqje ulur në kabllo', load: 'weight', needs: ['gym'], avoid: [] },
  dumbbellRow: { name: 'Tërheqje me një dorë, me dorëz', load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['back', 'neck', 'wrists'], perSide: true },
  bandRow: { name: exercises.brow.name, load: 'light', needs: ['bands'], avoid: [] },
  bandApart: { name: exercises.apart.name, load: 'light', needs: ['bands'], avoid: ['shoulders'] },
  proneRaise: { name: 'Ngritje e krahëve, shtrirë në bark', load: 'light', avoid: ['shoulders', 'neck', 'back'] },
  curl: { name: exercises.curl.name, load: 'light', needs: ['gym', 'dumbbells'], avoid: ['wrists'] },
  triceps: { name: exercises.tri.name, load: 'light', needs: ['gym'], avoid: ['wrists'] },
  plank: { name: exercises.plank.name, load: 'hold', avoid: ['shoulders', 'back', 'neck'] },
  sidePlank: { name: 'Dërrasa anash', load: 'hold', from: 'middle', avoid: ['shoulders', 'neck', 'back'], perSide: true },
  deadBug: { name: 'Krah e këmbë të kundërta, shtrirë (dead bug)', load: 'body', avoid: ['neck'], perSide: true },
  birdDog: { name: 'Krah e këmbë të kundërta, në gjunjë (bird dog)', load: 'body', avoid: ['wrists', 'knees'], perSide: true },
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
  hold: trunk,
  brace: ['deadBug', 'birdDog', 'plank'],
  balance: ['sidePlank', 'birdDog', 'deadBug'],
};

interface WorkoutPlan { name: string; slots: Slot[] }

const fullBody: WorkoutPlan[] = [
  { name: 'Trup i plotë A', slots: ['squat', 'push', 'pull', 'hold', 'glutes', 'calves'] },
  { name: 'Trup i plotë B', slots: ['hinge', 'press', 'pulldown', 'single', 'brace', 'rear'] },
  { name: 'Trup i plotë C', slots: ['single', 'push', 'pull', 'balance', 'glutes', 'arms'] },
];

const upperLower: WorkoutPlan[] = [
  { name: 'Këmbë dhe bark A', slots: ['squat', 'glutes', 'hold', 'single', 'calves'] },
  { name: 'Trupi i sipërm A', slots: ['push', 'pull', 'press', 'rear', 'arms', 'brace'] },
  { name: 'Këmbë dhe bark B', slots: ['hinge', 'single', 'brace', 'squat', 'calves'] },
  { name: 'Trupi i sipërm B', slots: ['press', 'pulldown', 'push', 'rear', 'arms', 'balance'] },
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
