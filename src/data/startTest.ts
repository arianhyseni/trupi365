import type { Level } from '../account/options';
import type { Sex } from './muscles';

// The trainer's own protocol, approved on 27 December 2026.
// The readable version is https://claude.ai/artifact/4VBoLNo9YhZiVL8NyaVF8f, and it has to say the same.

/** Kinds of push-ups in the test, the easiest first. */
export const pushKinds = ['wall', 'incline', 'knee', 'full'] as const;
export type PushKind = (typeof pushKinds)[number];

/** The kind of push-up the program starts with after the test. */
export type PushStart = 'wall' | 'knee' | 'full';

/** From this age on, the numbers for Mesatar and I avancuar: full push-ups for men, on the knees for women. From the Canadian CSEP table. */
export const pushLimits: [age: number, limits: Record<Sex, readonly [middle: number, advanced: number]>][] = [
  [60, { m: [8, 18], f: [5, 17] }],
  [50, { m: [10, 21], f: [7, 21] }],
  [40, { m: [13, 25], f: [11, 24] }],
  [30, { m: [17, 30], f: [13, 27] }],
  [20, { m: [22, 36], f: [15, 30] }],
  [0, { m: [23, 39], f: [18, 33] }],
];
/** This many full push-ups, or push-ups on the knees, are enough to start with that kind. */
export const FULL_START = 8;
export const KNEE_START = 5;

export const chairLimits = { young: [20, 30], from60: { m: [14, 20], f: [12, 18] } } as const satisfies { young: readonly [number, number]; from60: Record<Sex, readonly [number, number]> };
/** From 65, below this number of chair stands the member starts as a beginner. From the CDC. */
export const seniorChair: [age: number, lowest: Record<Sex, number>][] = [
  [90, { m: 7, f: 4 }],
  [85, { m: 8, f: 8 }],
  [80, { m: 10, f: 9 }],
  [75, { m: 11, f: 10 }],
  [70, { m: 12, f: 10 }],
  [65, { m: 12, f: 11 }],
];

export const plankLimits = [60, 120] as const;

export const CHAIR_SECONDS = 30;
/** A longer hold changes nothing in the program, so the clock stops here. */
export const PLANK_SECONDS = plankLimits[1];
export const STEP_SECONDS = 180;
export const STEP_SPEED = 96;
export const PULSE_SECONDS = 60;

/** Waist divided by height: from the first number on the risk is higher, from the second it is high. Not from this BMI on. */
export const waistLimits = [0.5, 0.6] as const;
export const WAIST_BMI = 35;

/** The site offers the test again after this many days. */
export const TEST_AGAIN_DAYS = 28;

export const levelOrder: Level[] = ['beginner', 'middle', 'advanced'];
