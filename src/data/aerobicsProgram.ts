import type { Level, Minutes } from '../account/options';
import { t, type Text } from '../i18n';
import type { Feeling } from '../lib/training';
import { moreExercises } from './moreExercises';
import type { Muscle } from './muscles';
import type { ProgramExerciseId, Range } from './fitnessProgram';

// The trainer approved these rules on 25 December 2026. Ask before changing them.
// The readable version is the section "Aerobi" in https://claude.ai/artifact/WSyqiPpyhChx7LK83iybV4, and it has to say the same.

export interface Step {
  name: string;
  /** How to do it, in one or two sentences. */
  how: string;
  /** Fine for members with sore knees. */
  gentle: boolean;
}

/** One foot always stays on the floor. Each step takes 8 beats and ends where it starts, so any two can follow each other. */
export const lowSteps = {
  march: { name: t('Marshim'), how: t('Ec në vend. Krahët lëvizin bashkë me këmbët.'), gentle: true },
  stepTouch: { name: t('Hap-prekje'), how: t('Bëj një hap anash dhe prek dyshemenë me këmbën tjetër. Pastaj nga ana tjetër.'), gentle: true },
  doubleStepTouch: { name: t('Dy hapa e prek'), how: t('Bëj dy hapa anash dhe prek. Pastaj kthehu me dy hapa.'), gentle: true },
  heelDig: { name: t('Thembra përpara'), how: t('Vendose thembrën përpara, me gishtat lart. Ndërro këmbët.'), gentle: true },
  sideTap: { name: t('Prekje anash'), how: t('Preke dyshemenë anash me majën e këmbës. Ndërro këmbët.'), gentle: true },
  mambo: { name: t('Mambo'), how: t('Bëj një hap përpara me një këmbë, kthe peshën mbrapa, pastaj një hap prapa.'), gentle: true },
  legCurlStep: { name: t('Thembra te vithet'), how: t('Hap këmbët dhe përkul njërën prapa, me thembrën drejt vitheve. Ndërro këmbët.'), gentle: true },
  grapevine: { name: t('Hapi i kryqëzuar'), how: t('Hap anash, këmba tjetër kalon prapa, hap anash dhe prek. Pastaj kthehu.'), gentle: false },
  vStep: { name: t('Hapi V'), how: t('Dy hapa të gjerë përpara, si shkronja V. Pastaj dy hapa prapa, me këmbët bashkë.'), gentle: false },
  boxStep: { name: t('Hapi katror'), how: t('Bëj katër hapa në formë katrori: përpara, kryq, prapa dhe anash.'), gentle: false },
  kneeLift: { name: t('Gjuri lart'), how: t('Ngrije gjurin deri te lartësia e ijes, pa kërcyer. Ndërro këmbët.'), gentle: false },
  lowKick: { name: t('Goditje e ulët me këmbë'), how: t('Ngrije këmbën e drejtë përpara, poshtë lartësisë së ijes. Ndërro këmbët.'), gentle: false },
} satisfies Record<string, Step>;

/** Both feet leave the floor. Only in Hi-Lo. */
export const highSteps = {
  jumpingJack: { name: moreExercises.jumpingJack.name, how: t('Kërce me këmbët hapur dhe krahët lart, pastaj mblidhi. Zbrit butë.'), gentle: false },
  highKnees: { name: moreExercises.highKnees.name, how: t('Vrapo në vend me gjunjët lart. Zbrit butë, në pjesën e përparme të shputës.'), gentle: false },
  buttKicks: { name: moreExercises.buttKicks.name, how: t('Vrapo në vend dhe çoji thembrat drejt vitheve.'), gentle: false },
  skaterJump: { name: moreExercises.skaterJump.name, how: t('Kërce anash nga njëra këmbë te tjetra. Zbrit butë, me gjurin pak të përkulur.'), gentle: false },
} satisfies Record<string, Step>;

export type LowStepId = keyof typeof lowSteps;
export type HighStepId = keyof typeof highSteps;
export type StepId = LowStepId | HighStepId;
export const steps: Record<StepId, Step> = { ...lowSteps, ...highSteps };

/** The floor part of a class, Pilates and strength. */
export const floorExercises: ProgramExerciseId[] = ['bridge', 'deadBug', 'birdDog', 'sidePlank', 'clamshell', 'sideLeg'];
export const MOST_FLOOR_SETS = 3;
export const FLOOR_REST = 20;
/** Before the floor part, to lay out the mat. */
export const GET_READY_SECONDS = 15;

export const stretches = [
  { id: 'stretchCalf', name: t('Zgjatje e pulpës'), how: t('Një këmbë prapa, me thembrën në dysheme. Përkul gjurin e përparmë.') },
  { id: 'stretchHamstring', name: t('Zgjatje e kofshës prapa'), how: t('Ulu me një këmbë të drejtë përpara dhe përkulu lehtë drejt saj.') },
  { id: 'stretchQuadriceps', name: t('Zgjatje e kofshës përpara'), how: t('Shtrihu anash dhe afroje thembrën te vithet.') },
  { id: 'stretchGluteal', name: t('Zgjatje e vitheve'), how: t('Shtrihu në shpinë, vendose një këmbë mbi gjurin tjetër dhe tërhiqe lehtë drejt gjoksit.') },
  { id: 'stretchChest', name: t('Zgjatje e gjoksit'), how: t('Hapi krahët prapa dhe ngrije gjoksin.') },
  { id: 'stretchBack', name: t('Zgjatje e shpinës'), how: t('Shtrihu në shpinë dhe afroji të dy gjunjët te gjoksi.') },
];
/** Seconds for one long stretch, both sides together. */
export const STRETCH_SECONDS = 40;

/** At the end of the warm-up, 10 seconds each. */
export const shortStretches = [
  { name: t('Zgjatje e shkurtër e pulpave'), how: t('Një këmbë prapa, me thembrën në dysheme. Ndërro pas 5 sekondash.') },
  { name: t('Zgjatje e shkurtër e gjoksit'), how: t('Hapi krahët prapa dhe ngrije gjoksin.') },
  { name: t('Zgjatje e shkurtër anash'), how: t('Ngrije një krah dhe përkulu anash. Ndërro pas 5 sekondash.') },
];
export const SHORT_STRETCH_SECONDS = 10;

/** Minutes of each part. */
export interface Parts { warmUp: number; aerobics: number; floor: number; coolDown: number }
export type ClassMinutes = Minutes | 15 | 25 | 35 | 40;
// 15, 25, 35 and 40 are only for beginners on their way to the minutes they chose.
export const classParts: Record<ClassMinutes, Parts> = {
  10: { warmUp: 2, aerobics: 7, floor: 0, coolDown: 1 },
  15: { warmUp: 2, aerobics: 9, floor: 3, coolDown: 1 },
  20: { warmUp: 3, aerobics: 11, floor: 4, coolDown: 2 },
  25: { warmUp: 4, aerobics: 12, floor: 6, coolDown: 3 },
  30: { warmUp: 5, aerobics: 14, floor: 7, coolDown: 4 },
  35: { warmUp: 5, aerobics: 17, floor: 8, coolDown: 5 },
  40: { warmUp: 5, aerobics: 20, floor: 10, coolDown: 5 },
  45: { warmUp: 5, aerobics: 22, floor: 12, coolDown: 6 },
};

/** Beginners start with this many minutes, and with 15 if that is too hard. */
export const START_MINUTES = 20;
export const MORE_MINUTES = 5;
/** The combination changes, and the class gets harder, after this many weeks. */
export const CHANGE_WEEKS = 2;

export const COMBINATION_STEPS = 4;
export const STEP_BEATS = 8;
export const combinationCount: Record<Level, number> = { beginner: 1, middle: 2, advanced: 3 };
/** A combination needs this many minutes to be learned and enjoyed, so short classes have fewer. */
export const COMBINATION_MINUTES = 3.5;

/** Beats a minute, from slow to fast. */
export const speeds: Record<Level | 'senior' | 'hiLo', Range> = {
  senior: [110, 120], beginner: [120, 125], middle: [125, 132], advanced: [132, 140], hiLo: [140, 150],
};
export const MORE_SPEED = 2;
export const WARM_UP_SPEED = 120;
export const SLOW_SPEED = 110;

/** Which muscles the aerobic part works. It has no sets. */
export const aerobicsMuscles: { main: Muscle[]; helping: Muscle[] } = { main: ['quadriceps', 'gluteal', 'calves'], helping: ['hamstring', 'deltoids'] };
/** What a finished class is saved as. */
export const classLog = {
  aerobics: 'Aerobi',
  'aerobics-floor': 'Pilates dhe forcë',
  hiit: 'Intervale',
  'hiit-floor': 'Ushtrime në dysheme',
} satisfies Record<string, Text>;

/** What a member can say about a class. */
export const feelingNames: Record<Feeling, string> = { easy: t('E lehtë'), right: t('Si duhet'), hard: t('E rëndë') };

export const AEROBICS_EFFORT = t('Lëviz aq sa mund të flasësh, por jo të këndosh. Nëse një orë është e rëndë, bëj hapat më të vegjël dhe mos ndalo papritur.');
export const SENIOR_AEROBICS = t('Puno me lodhje mesatare, 5 ose 6 nga 10. Mbaje një karrige pranë dhe mos u kthe shpejt. Tri ditë në javë ushtro drejtpeshimin: qëndro në një këmbë pranë karrigeje, 10 deri 30 sekonda për këmbë.');
