import { HEALTH_VERSION, type Level, type Profile, type SavedHealth, type SoreArea } from '../account/options';
import {
  FULL_START, KNEE_START, TEST_AGAIN_DAYS, WAIST_BMI, chairLimits, levelOrder, plankLimits, pushLimits, seniorChair, waistLimits,
  type PushKind, type PushStart,
} from '../data/startTest';
import { SENIOR_AGE } from '../data/fitnessProgram';
import type { Sex } from '../data/muscles';
import { partsOf } from './date';
import { daysBetween } from './goal';

/** What a member wrote down on one day. Everything they skipped is empty. */
export interface TestResult {
  /** yyyy-mm-dd */
  taken_on: string;
  push_kind: PushKind | null;
  push_count: number | null;
  chair_count: number | null;
  plank_seconds: number | null;
  waist_cm: number | null;
  /** Heartbeats in the minute after the step test. */
  pulse: number | null;
}

export type TestPart = 'push' | 'chair' | 'plank' | 'waist' | 'step';
export const levelParts = ['push', 'chair', 'plank'] as const satisfies TestPart[];

/** Pain in one of these areas leaves a test out. */
const avoid: Record<TestPart, SoreArea[]> = {
  push: ['shoulders', 'wrists', 'neck', 'back', 'knees'],
  chair: ['knees', 'hips'],
  plank: ['shoulders', 'back', 'neck'],
  waist: [],
  step: ['knees', 'hips', 'ankles'],
};

type Member = Pick<Profile, 'sex' | 'birth_year' | 'trained_lately' | 'height_cm' | 'weight_kg'>;
type Health = Pick<SavedHealth, 'needs_doctor' | 'pregnancy' | 'recent_birth' | 'questions_version' | 'sore_areas'>;

export type TestChoice =
  | { status: 'ready'; parts: TestPart[] }
  /** The questions about health, age or recent training are not answered yet. */
  | { status: 'questions' }
  /** The program stays at the first level, so a test would change nothing. */
  | { status: 'doctor' }
  /** The first easy weeks. */
  | { status: 'later' }
  /** Pain leaves out everything that decides the level. */
  | { status: 'pain' };

export const ageOf = (birth_year: number, today: string) => partsOf(today).year - birth_year;

/** Which tests a member may do. `easy` is from their program: the first weeks of someone who did not train lately. */
export function testChoice(profile: Member, health: Health | null, easy: boolean, today: string): TestChoice {
  if (health && (health.pregnancy || health.recent_birth || health.needs_doctor)) return { status: 'doctor' };
  if (!health || health.questions_version < HEALTH_VERSION || profile.birth_year === null || profile.trained_lately === null) return { status: 'questions' };
  if (easy) return { status: 'later' };
  const senior = ageOf(profile.birth_year, today) >= SENIOR_AGE;
  const parts = (Object.keys(avoid) as TestPart[]).filter((part) => {
    if (senior && part !== 'chair' && part !== 'waist') return false;
    if (part === 'waist' && isVeryHeavy(profile)) return false;
    return !avoid[part].some((area) => health.sore_areas.includes(area));
  });
  return parts.some((part) => (levelParts as TestPart[]).includes(part)) ? { status: 'ready', parts } : { status: 'pain' };
}

/** Offered to those who never did it, and again after four weeks. */
export const isTestDue = (last: string | null, today: string) => last === null || daysBetween(last, today) >= TEST_AGAIN_DAYS;

/** The waist says little about the health of someone this heavy. */
const isVeryHeavy = ({ height_cm, weight_kg }: Pick<Profile, 'height_cm' | 'weight_kg'>) =>
  height_cm !== null && weight_kg !== null && weight_kg / (height_cm / 100) ** 2 >= WAIST_BMI;

const levelFrom = (value: number, [middle, advanced]: readonly [number, number]): Level => (value >= advanced ? 'advanced' : value >= middle ? 'middle' : 'beginner');
const byAge = <T,>(rows: [age: number, value: T][], age: number) => rows.find(([from]) => age >= from)![1];

function pushLevel(kind: PushKind, count: number, sex: Sex, age: number): Level {
  if (kind === 'full' || (kind === 'knee' && sex === 'f')) return levelFrom(count, byAge(pushLimits, age)[sex]);
  return 'beginner';
}

/** The level of each test that was done. Only for members under 65. */
export function levelsOf(result: TestResult, sex: Sex, age: number): Partial<Record<(typeof levelParts)[number], Level>> {
  const { push_kind, push_count, chair_count, plank_seconds } = result;
  return {
    ...(push_kind && push_count !== null && { push: pushLevel(push_kind, push_count, sex, age) }),
    ...(chair_count !== null && { chair: levelFrom(chair_count, age >= 60 ? chairLimits.from60[sex] : chairLimits.young) }),
    ...(plank_seconds !== null && { plank: levelFrom(plank_seconds, plankLimits) }),
  };
}

export interface Outcome {
  /** The level of the test. Null from 65, when only the lowest number counts, and without any test for the level. */
  tested: Level | null;
  /** The level of the program from now on. */
  level: Level;
  /** A higher level the member can choose. */
  offer: Level | null;
}

/** What the results mean for the level the member has now. */
export function outcomeOf(result: TestResult, profile: Pick<Profile, 'sex' | 'level' | 'place'>, age: number): Outcome {
  const { level, sex, place } = profile;
  if (age >= SENIOR_AGE) {
    const low = result.chair_count !== null && result.chair_count < byAge(seniorChair, age)[sex];
    return { tested: null, level: low ? 'beginner' : level, offer: null };
  }
  const found = Object.values(levelsOf(result, sex, age)).map((l) => levelOrder.indexOf(l)).sort();
  if (!found.length) return { tested: null, level, offer: null };
  // The middle one of three, the lower one of two.
  const tested = found[found.length === 3 ? 1 : 0];
  const now = levelOrder.indexOf(level);
  // One test is too little to move up. In the gym, Mesatar brings barbells, and this test does not show that technique.
  const up = tested > now && level === 'beginner' && place === 'home' && found.length > 1;
  return { tested: levelOrder[tested], level: levelOrder[Math.min(tested, now)], offer: up ? 'middle' : null };
}

/** The kind of push-up the program starts with, or null when that test was left out. */
export function pushStartOf({ push_kind, push_count }: Pick<TestResult, 'push_kind' | 'push_count'>): PushStart | null {
  if (!push_kind || push_count === null) return null;
  if (push_kind === 'full') return push_count >= FULL_START ? 'full' : 'knee';
  return push_kind === 'knee' && push_count >= KNEE_START ? 'knee' : 'wall';
}

export type WaistRisk = 'good' | 'raised' | 'high';

/** Waist against height, or null when it can't be told. */
export function waistOf(waist_cm: number | null, body: Pick<Profile, 'height_cm' | 'weight_kg'>): { ratio: number; risk: WaistRisk } | null {
  if (waist_cm === null || body.height_cm === null || isVeryHeavy(body)) return null;
  // Cut, not rounded, so that 0.499 does not show as 0.5 and count as good.
  const ratio = Math.floor((waist_cm / body.height_cm) * 100 + 1e-9) / 100;
  return { ratio, risk: ratio >= waistLimits[1] ? 'high' : ratio >= waistLimits[0] ? 'raised' : 'good' };
}
