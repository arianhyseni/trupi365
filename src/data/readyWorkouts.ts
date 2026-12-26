import { t, type Text } from '../i18n';
import type { Load, ProgramExerciseId } from './fitnessProgram';
import type { LogKind } from './logging';

// The trainer approved these workouts, with the exercises in readyExtras, on 25 December 2026. Ask before changing them.
// The readable version is https://claude.ai/artifact/9XWR2dJZ6x7LgE4vQMxuHs, and it has to say the same.

export type ReadyPlace = 'home' | 'gym';

interface Extra {
  load: Load;
  perSide?: boolean;
  /** What is written down for a set. */
  kind: LogKind;
  /** Done on a machine or a cable. */
  machine?: boolean;
}

/** Exercises that no personal program used at first. How they are done and written down in a ready workout is here. */
export const readyExtras = {
  wallSit: { load: 'hold', kind: 'time' },
  legExtension: { load: 'light', kind: 'weight', machine: true },
  seatedLegCurl: { load: 'light', kind: 'weight', machine: true },
  cableCrunch: { load: 'light', kind: 'weight', machine: true },
  woodchopper: { load: 'light', kind: 'weight', machine: true, perSide: true },
  straightArmPulldown: { load: 'light', kind: 'weight', machine: true },
  lowToHighCableCrossover: { load: 'light', kind: 'weight', machine: true },
  pecDeck: { load: 'light', kind: 'weight', machine: true },
  bentOverRearDeltFly: { load: 'light', kind: 'weight' },
  dumbbellFrontRaise: { load: 'light', kind: 'weight' },
  reversePecDeck: { load: 'light', kind: 'weight', machine: true },
  facePull: { load: 'light', kind: 'weight', machine: true },
  dumbbellTricepsKickback: { load: 'light', kind: 'weight', perSide: true },
  diamondPushUp: { load: 'body', kind: 'reps' },
} satisfies Record<string, Extra>;

export const readyExtra = (id: string): Extra | undefined => (readyExtras as Record<string, Extra>)[id];

export type ReadyExerciseId = ProgramExerciseId | keyof typeof readyExtras;

export interface ReadyWorkout {
  /** Saved with the workout, and how it is recognised later. Changing it makes old ones count as planned days. */
  name: Text;
  /** What you need at home. */
  homeNeeds: string;
  home: ReadyExerciseId[];
  gym: ReadyExerciseId[];
}

/** One workout for each part of the body in bodyAreas.ts. "all" is the full body. Swimming has none. */
export const readyWorkouts: Record<string, ReadyWorkout> = {
  glutes: {
    name: 'Stërvitje gati: vithet',
    homeNeeds: t('Pa pajisje'),
    home: ['sumoSquat', 'lunge', 'bridge', 'donkeyKick', 'clamshell'],
    gym: ['rdl', 'weightedGluteBridge', 'dumbbellReverseLunge', 'cableGluteKickback', 'hipAbductionMachine'],
  },
  legs: {
    name: 'Stërvitje gati: këmbët',
    homeNeeds: t('Pa pajisje'),
    home: ['bodySquat', 'forwardLunge', 'wallSit', 'bridge', 'calfRaise'],
    gym: ['legPress', 'rdl', 'legExtension', 'seatedLegCurl', 'seatedCalfRaise'],
  },
  abs: {
    name: 'Stërvitje gati: barku',
    homeNeeds: t('Pa pajisje'),
    home: ['plank', 'deadBug', 'reverseCrunch', 'heelTouch', 'birdDog'],
    gym: ['cableCrunch', 'plank', 'reverseCrunch', 'woodchopper', 'birdDog'],
  },
  back: {
    name: 'Stërvitje gati: shpina',
    homeNeeds: t('Peshqir dhe derë'),
    home: ['towelDoorRow', 'proneRaise', 'supermanPull', 'birdDog'],
    gym: ['latPulldown', 'cableRow', 'chestSupportedDumbbellRow', 'straightArmPulldown'],
  },
  chest: {
    name: 'Stërvitje gati: gjoksi',
    homeNeeds: t('Karrige ose divan'),
    home: ['inclinePushUp', 'kneePushUp', 'wallPushUp'],
    gym: ['dumbbellBenchPress', 'chestMachine', 'lowToHighCableCrossover', 'pecDeck'],
  },
  shoulders: {
    name: 'Stërvitje gati: supet',
    homeNeeds: t('Pesha dore'),
    home: ['overheadPress', 'dumbbellLateralRaise', 'bentOverRearDeltFly', 'dumbbellFrontRaise'],
    gym: ['machineShoulderPress', 'dumbbellLateralRaise', 'reversePecDeck', 'facePull'],
  },
  arms: {
    name: 'Stërvitje gati: krahët',
    homeNeeds: t('Pesha dore dhe karrige'),
    home: ['curl', 'dumbbellTricepsKickback', 'hammerCurl', 'diamondPushUp'],
    gym: ['cableCurl', 'ropePushdown', 'hammerCurl', 'overheadTricepsExtension'],
  },
  all: {
    name: 'Stërvitje gati: gjithë trupi',
    homeNeeds: t('Pa pajisje'),
    home: ['bodySquat', 'kneePushUp', 'bridge', 'proneRaise', 'forwardLunge', 'deadBug'],
    gym: ['gobletSquat', 'chestMachine', 'latPulldown', 'rdl', 'machineShoulderPress', 'plank'],
  },
};

export const readyNames: Text[] = Object.values(readyWorkouts).map((w) => w.name);

export const readySets = { beginner: 2, trained: 3 };
export const readyMinutes = { warmUp: 4, coolDown: 2 };
