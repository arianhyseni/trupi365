import { t } from '../i18n';
import type { Load, ProgramExerciseId } from './fitnessProgram';

// The trainer approved these workouts, with the exercises in readyExtras, on 25 December 2026. Ask before changing them.
// The readable version is https://claude.ai/artifact/9XWR2dJZ6x7LgE4vQMxuHs, and it has to say the same.

export type ReadyPlace = 'home' | 'gym';

/** Exercises that no personal program uses, so their kind of dose is written here. */
export const readyExtras = {
  wallSit: { load: 'hold' },
  legExtension: { load: 'light' },
  seatedLegCurl: { load: 'light' },
  cableCrunch: { load: 'light' },
  woodchopper: { load: 'light', perSide: true },
  straightArmPulldown: { load: 'light' },
  lowToHighCableCrossover: { load: 'light' },
  pecDeck: { load: 'light' },
  bentOverRearDeltFly: { load: 'light' },
  dumbbellFrontRaise: { load: 'light' },
  reversePecDeck: { load: 'light' },
  facePull: { load: 'light' },
  dumbbellTricepsKickback: { load: 'light', perSide: true },
  diamondPushUp: { load: 'body' },
} satisfies Record<string, { load: Load; perSide?: boolean }>;

export type ReadyExerciseId = ProgramExerciseId | keyof typeof readyExtras;

export interface ReadyWorkout {
  /** What you need at home. */
  homeNeeds: string;
  home: ReadyExerciseId[];
  gym: ReadyExerciseId[];
}

/** One workout for each part of the body in bodyAreas.ts. "all" is the full body. Swimming has none. */
export const readyWorkouts: Record<string, ReadyWorkout> = {
  glutes: {
    homeNeeds: t('Pa pajisje'),
    home: ['sumoSquat', 'lunge', 'bridge', 'donkeyKick', 'clamshell'],
    gym: ['rdl', 'weightedGluteBridge', 'dumbbellReverseLunge', 'cableGluteKickback', 'hipAbductionMachine'],
  },
  legs: {
    homeNeeds: t('Pa pajisje'),
    home: ['bodySquat', 'forwardLunge', 'wallSit', 'bridge', 'calfRaise'],
    gym: ['legPress', 'rdl', 'legExtension', 'seatedLegCurl', 'seatedCalfRaise'],
  },
  abs: {
    homeNeeds: t('Pa pajisje'),
    home: ['plank', 'deadBug', 'reverseCrunch', 'heelTouch', 'birdDog'],
    gym: ['cableCrunch', 'plank', 'reverseCrunch', 'woodchopper', 'birdDog'],
  },
  back: {
    homeNeeds: t('Peshqir dhe derë'),
    home: ['towelDoorRow', 'proneRaise', 'supermanPull', 'birdDog'],
    gym: ['latPulldown', 'cableRow', 'chestSupportedDumbbellRow', 'straightArmPulldown'],
  },
  chest: {
    homeNeeds: t('Karrige ose divan'),
    home: ['inclinePushUp', 'kneePushUp', 'wallPushUp'],
    gym: ['dumbbellBenchPress', 'chestMachine', 'lowToHighCableCrossover', 'pecDeck'],
  },
  shoulders: {
    homeNeeds: t('Pesha dore'),
    home: ['overheadPress', 'dumbbellLateralRaise', 'bentOverRearDeltFly', 'dumbbellFrontRaise'],
    gym: ['machineShoulderPress', 'dumbbellLateralRaise', 'reversePecDeck', 'facePull'],
  },
  arms: {
    homeNeeds: t('Pesha dore dhe karrige'),
    home: ['curl', 'dumbbellTricepsKickback', 'hammerCurl', 'diamondPushUp'],
    gym: ['cableCurl', 'ropePushdown', 'hammerCurl', 'overheadTricepsExtension'],
  },
  all: {
    homeNeeds: t('Pa pajisje'),
    home: ['bodySquat', 'kneePushUp', 'bridge', 'proneRaise', 'forwardLunge', 'deadBug'],
    gym: ['gobletSquat', 'chestMachine', 'latPulldown', 'rdl', 'machineShoulderPress', 'plank'],
  },
};

export const readySets = { beginner: 2, trained: 3 };
export const readyMinutes = { warmUp: 4, coolDown: 2 };
