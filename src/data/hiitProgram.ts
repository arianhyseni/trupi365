import type { Level, Minutes, SoreArea } from '../account/options';
import { t } from '../i18n';
import { highSteps, lowSteps } from './aerobicsProgram';
import { exercises } from './exercises';
import { programExercises } from './fitnessProgram';
import { moreExercises } from './moreExercises';
import type { Muscle } from './muscles';

// The trainer approved these rules on 25 December 2026. Ask before changing them.
// The readable version is the section "HIIT" in https://claude.ai/artifact/WSyqiPpyhChx7LK83iybV4, and it has to say the same.
// Which areas each move loads is Claude's choice, after the same exercises in Fitnes.

export interface Move {
  name: string;
  /** How to do it, in one or two sentences. */
  how: string;
  main: Muscle[];
  helping: Muscle[];
  /** Left out for members with pain in one of these areas. */
  avoid: SoreArea[];
  /** Too fast or too close to the floor from 65. */
  notForSeniors?: true;
  /** Too much for the stomach in the first weeks after a birth. */
  notAfterBirth?: true;
  /** Aerobics steps move with the beat and are not counted as sets. */
  step?: true;
}

type Known = Pick<Move, 'name' | 'main' | 'helping'>;
/** The English name in brackets is on the page of the exercise. Here the name has to stay short. */
const known = ({ name, main, helping }: Known) => ({ name: name.replace(/ \(.*\)$/, ''), main, helping });
const step = ({ name, how }: Pick<Move, 'name' | 'how'>) => ({ name, how, main: ['quadriceps', 'gluteal'] as Muscle[], helping: ['calves', 'abs'] as Muscle[], step: true as const });

export const moves = {
  bodySquat: { ...known(programExercises.bodySquat), how: t('Uli vithet prapa dhe poshtë, me gjithë shputën në dysheme. Ngrihu fuqishëm.'), avoid: ['knees', 'hips', 'ankles'] },
  lunge: { ...known(exercises.lunge), how: t('Bëj një hap prapa dhe ule gjurin drejt dyshemesë. Ndërro këmbët.'), avoid: ['knees', 'hips', 'ankles'] },
  side: { ...known(exercises.side), how: t('Bëj një hap të gjerë anash dhe ulu mbi atë këmbë. Ndërro anët.'), avoid: ['knees', 'hips', 'ankles'] },
  bridge: { ...known(exercises.bridge), how: t('Shtrihu në shpinë me gjunjët e përkulur dhe ngrije vithen lart. Ule ngadalë.'), avoid: ['neck'] },

  pushUp: { ...known(exercises.push), how: t('Mbaje trupin drejt si dërrasë. Ule gjoksin afër dyshemesë dhe shtyj.'), avoid: ['shoulders', 'wrists', 'neck', 'back'] },
  kneePushUp: { ...known(programExercises.kneePushUp), how: t('Me gjunjët në dysheme, ule gjoksin poshtë dhe shtyj. Mbaje trupin drejt.'), avoid: ['shoulders', 'wrists', 'neck', 'knees'] },
  inchworm: { ...known(moreExercises.inchworm), how: t('Përkulu, ec me duar përpara deri në dërrasë dhe kthehu.'), avoid: ['shoulders', 'wrists', 'back', 'neck'], notForSeniors: true, notAfterBirth: true },
  bearCrawl: { ...known(moreExercises.bearCrawl), how: t('Mbështetu në duar dhe në majat e këmbëve, me gjunjët pak mbi dysheme. Ec ngadalë përpara dhe prapa.'), avoid: ['shoulders', 'wrists', 'knees', 'back', 'neck'], notForSeniors: true, notAfterBirth: true },
  crabWalk: { ...known(moreExercises.crabWalk), how: t('Mbështetu në duar dhe në këmbë, me barkun lart. Ec përpara dhe prapa.'), avoid: ['shoulders', 'wrists', 'knees'], notForSeniors: true, notAfterBirth: true },

  taps: { ...known(exercises.taps), how: t('Në dërrasë me krahë të drejtë, preke supin me dorën tjetër. Mos i lëviz ijet.'), avoid: ['shoulders', 'wrists', 'back', 'neck'], notForSeniors: true, notAfterBirth: true },
  upDownPlank: { ...known(moreExercises.upDownPlank), how: t('Nga duart zbrit në bërryla dhe ngjitu prapë. Ndërro dorën e parë.'), avoid: ['shoulders', 'wrists', 'back', 'neck'], notForSeniors: true, notAfterBirth: true },
  mountainClimber: { ...known(moreExercises.mountainClimber), how: t('Në dërrasë, çoji gjunjët drejt gjoksit me radhë. Mbaje shpinën drejt.'), avoid: ['shoulders', 'wrists', 'back', 'neck', 'hips', 'knees'], notForSeniors: true, notAfterBirth: true },
  birdDog: { ...known(programExercises.birdDog), how: t('Në gjunjë dhe duar, zgjate një krah dhe këmbën e kundërt. Ndërro anët.'), avoid: ['wrists', 'knees'] },
  deadBug: { ...known(programExercises.deadBug), how: t('Shtrihu në shpinë dhe zgjate një krah dhe këmbën e kundërt. Mbaje shpinën në dysheme.'), avoid: ['neck'] },

  march: { ...step({ name: exercises.march.name, how: t('Ec shpejt në vend, me gjunjët lart dhe krahët që punojnë.') }), avoid: [] },
  kneeLift: { ...step(lowSteps.kneeLift), avoid: ['knees', 'hips', 'ankles'] },
  lowKick: { ...step(lowSteps.lowKick), avoid: ['knees', 'hips', 'ankles'] },
  stepTouch: { ...step(lowSteps.stepTouch), avoid: [] },

  jumpSquat: { ...known(moreExercises.jumpSquat), how: t('Ulu dhe kërce lart. Zbrit butë, me gjunjët pak të përkulur.'), avoid: [] },
  skaterJump: { ...known(moreExercises.skaterJump), how: highSteps.skaterJump.how, avoid: [] },
  burpee: { ...known(moreExercises.burpee), how: t('Vëri duart në dysheme, çoji këmbët prapa, ktheji dhe kërce lart.'), avoid: ['shoulders', 'wrists', 'neck'] },
  jumpingJack: { ...known(moreExercises.jumpingJack), how: highSteps.jumpingJack.how, avoid: [] },
  highKnees: { ...known(moreExercises.highKnees), how: highSteps.highKnees.how, avoid: [] },
  buttKicks: { ...known(moreExercises.buttKicks), how: highSteps.buttKicks.how, avoid: [] },
} satisfies Record<string, Move>;

export type MoveId = keyof typeof moves;

/** A round has one move from each row, in this order. */
export const rows: MoveId[][] = [
  ['bodySquat', 'lunge', 'side', 'bridge'],
  ['pushUp', 'kneePushUp', 'inchworm', 'bearCrawl', 'crabWalk'],
  ['taps', 'upDownPlank', 'mountainClimber', 'birdDog', 'deadBug'],
  ['march', 'kneeLift', 'lowKick', 'stepTouch'],
];
/** Never offered without the member's choice. The core has none. */
export const jumpRows: MoveId[][] = [['jumpSquat', 'skaterJump'], ['burpee'], [], ['jumpingJack', 'highKnees', 'buttKicks']];

/** Seconds for one move, work and rest together. */
export const MOVE_SECONDS = 60;
/** Seconds between two rounds. */
export const ROUND_REST = 60;
export const EASY_WORK = 20;
/** Seconds of work when a level starts and at the most. */
export const workSeconds: Record<Level, readonly [number, number]> = { beginner: [20, 30], middle: [30, 40], advanced: [40, 40] };
export const MORE_WORK = 5;

/** Minutes of each part, and rounds. */
export interface HiitParts { warmUp: number; rounds: number; floor: number; coolDown: number }
export const hiitParts: Record<Minutes, HiitParts> = {
  10: { warmUp: 3, rounds: 1, floor: 0, coolDown: 3 },
  20: { warmUp: 3, rounds: 3, floor: 0, coolDown: 3 },
  30: { warmUp: 5, rounds: 4, floor: 0, coolDown: 6 },
  45: { warmUp: 5, rounds: 4, floor: 15, coolDown: 6 },
};
export const BEGINNER_ROUNDS = 2;

/** For the warm-up. Gentle, so they suit everyone. */
export const warmUpSteps = ['march', 'stepTouch', 'heelDig', 'legCurlStep', 'sideTap', 'mambo'] as const;

/** How hard the intervals should feel, from 1 to 10. */
export const efforts: Record<Level | 'easy', string> = { easy: '5–6', beginner: '7', middle: '7–8', advanced: '8–9' };
