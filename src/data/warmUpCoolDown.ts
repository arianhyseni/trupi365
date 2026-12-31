import type { SoreArea } from '../account/options';
import { t } from '../i18n';
import { lowSteps, stretches as classStretches } from './aerobicsProgram';
import { programExercises } from './fitnessProgram';
import type { Muscle } from './muscles';

// The trainer approved these rules on 31 December 2026. Ask before changing them.
// The readable version is https://claude.ai/artifact/3RrmW2KAuqXo1aS8QJq9FU, and it has to say the same.
// Which areas each move and stretch loads is Claude's choice, after the same exercises in Fitnes.

export interface GuideMove {
  name: string;
  how: string;
  /** Left out for members with pain in one of these areas. */
  avoid: SoreArea[];
  /** What changes halfway, for example the leg. Without it, the move goes on to the end. */
  halves?: [string, string];
  /** The figure of the second half. Without one, the figure turns to the other side. */
  secondFigure?: string;
  /** Not from 65. */
  notForSeniors?: true;
  /** Done standing on one leg, so older members stay near a wall. */
  balance?: true;
}

const legs: [string, string] = [t('Këmba e parë'), t('Tani këmba tjetër')];
const arms: [string, string] = [t('Krahu i parë'), t('Tani krahu tjetër')];
const step = ({ name, how }: { name: string; how: string }, avoid: SoreArea[] = []): GuideMove => ({ name, how, avoid });

/** The slow moves before a workout, without weight. */
export const warmUpMoves = {
  halfSquat: { name: t('Gjysmë-ulje'), how: t('Ulu ngadalë vetëm deri në gjysmë. Vithet shkojnë prapa, shputat rrinë në dysheme.'), avoid: ['knees', 'hips', 'ankles'] },
  hipHinge: { name: t('Përkulje nga ijet pa peshë'), how: t('Çoji ijet prapa, me shpinën drejt dhe gjunjët pak të përkulur. Pastaj ngrihu.'), avoid: ['back', 'hips'] },
  legCurlStep: step(lowSteps.legCurlStep),
  legSwing: { name: t('Lëkundje e këmbës para e prapa'), how: t('Mbahu te muri dhe lëkunde këmbën pak para e prapa.'), avoid: ['back', 'hips'], halves: legs, balance: true },
  armCircles: { name: t('Rrotullim i krahëve'), how: t('Bëj rrathë të mëdhenj e të ngadaltë me krahë.'), avoid: ['shoulders', 'neck'], halves: [t('Përpara'), t('Tani prapa')], secondFigure: 'armCirclesBack' },
  wallPushUp: { name: programExercises.wallPushUp.name, how: t('Vendosi duart në mur, afroje gjoksin ngadalë dhe shtyj.'), avoid: ['shoulders', 'wrists'] },
  armOpening: { name: t('Hapje e krahëve anash'), how: t('Hapi krahët gjerë, pastaj kryqëzoji para gjoksit.'), avoid: ['shoulders'] },
  trunkRotation: { name: t('Rrotullim i trupit'), how: t('Në këmbë, rrotullohu majtas e djathtas me krahë të lirshëm. Ijet rrinë në vend.'), avoid: ['back'] },
  kneeLift: { ...step(lowSteps.kneeLift, ['knees', 'hips', 'ankles']), balance: true },
  // Only take the place of moves that pain rules out.
  heelDig: step(lowSteps.heelDig),
  sideTap: step(lowSteps.sideTap),
  march: step(lowSteps.march),
  stepTouch: step(lowSteps.stepTouch),
} satisfies Record<string, GuideMove>;
export type WarmUpMoveId = keyof typeof warmUpMoves;

const [calf, hamstring, quadriceps, gluteal, chest, back] = classStretches;
export const stretchMoves = {
  stretchQuadriceps: { ...step(quadriceps, ['knees']), halves: legs },
  stretchHamstring: { ...step(hamstring, ['back']), halves: legs },
  stretchGluteal: { ...step(gluteal, ['hips']), halves: legs },
  stretchCalf: { ...step(calf, ['ankles']), halves: legs, balance: true },
  stretchHipFlexor: { name: t('Zgjatje e përkulësve të ijes'), how: t('Njëri gju në dysheme, këmba tjetër përpara. Çoji ijet butë përpara.'), avoid: ['knees', 'hips'], halves: legs, notForSeniors: true },
  stretchChest: step(chest, ['shoulders']),
  stretchBack: step(back),
  stretchShoulder: { name: t('Zgjatje e supit'), how: t('Çoje një krah drejt përpara gjoksit dhe mbaje me dorën tjetër.'), avoid: ['shoulders'], halves: arms },
  stretchTriceps: { name: t('Zgjatje e tricepsit'), how: t('Ngrije një krah, përkule bërrylin pas kokës dhe shtyje butë me dorën tjetër.'), avoid: ['shoulders', 'neck'], halves: arms },
} satisfies Record<string, GuideMove>;
export type StretchId = keyof typeof stretchMoves;

export type Day = 'legs' | 'upper' | 'whole';
export const warmUpLists: Record<Day, WarmUpMoveId[]> = {
  legs: ['halfSquat', 'hipHinge', 'legCurlStep', 'legSwing'],
  upper: ['armCircles', 'wallPushUp', 'armOpening', 'trunkRotation'],
  whole: ['halfSquat', 'armCircles', 'hipHinge', 'wallPushUp', 'trunkRotation', 'kneeLift'],
};
/** Fine for everyone, when pain rules out too much of the lists. */
export const warmUpSpares: WarmUpMoveId[] = ['legCurlStep', 'heelDig', 'sideTap', 'stepTouch', 'march'];
export const stretchLists: Record<Day, StretchId[]> = {
  legs: ['stretchQuadriceps', 'stretchHamstring', 'stretchGluteal', 'stretchCalf', 'stretchHipFlexor'],
  upper: ['stretchChest', 'stretchBack', 'stretchShoulder', 'stretchTriceps'],
  whole: ['stretchHamstring', 'stretchChest', 'stretchQuadriceps', 'stretchBack', 'stretchGluteal', 'stretchCalf', 'stretchShoulder'],
};

export const legMuscles: Muscle[] = ['quadriceps', 'hamstring', 'gluteal', 'calves', 'adductors'];
export const upperMuscles: Muscle[] = ['chest', 'upper-back', 'deltoids', 'biceps', 'triceps', 'trapezius', 'forearm'];
/** With this part of the sets on one half of the body, it is a day for that half. */
export const ONE_HALF = 0.8;

/** Seconds of easy movement at the start: a minute in short warm-ups, two in longer ones. */
export const easySeconds = (minutes: number) => (minutes >= 4 ? 120 : 60);
export const MOVE_SECONDS = 30;
/** Seconds for one stretch, both sides together, and longer from 65. */
export const stretchSeconds = { normal: 40, senior: 60 };
/** How many stretches fit in the minutes of a cool-down. The rest is a slow walk. */
export const stretchCount: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 6, 6: 7 };
/** From 65, a cool-down is at least this long. */
export const SENIOR_COOL_DOWN = 2;
