import type { Load, ProgramExercise, Range } from './fitnessProgram';
import type { LogKind } from './logging';

// The trainer approved this table on 27 December 2026. Ask before changing it.
// The readable version is https://claude.ai/artifact/NnQoQrHryUjHbBug7s2g6v, and https://claude.ai/artifact/A4xDMDKX1Tf686x22Sa4b4
// for the 31 exercises at the end. They have to say the same.

/** Exercises of the library that only members choose themselves. The programs of the site never pick them. */
export interface OwnExtra extends Pick<ProgramExercise, 'load' | 'avoid' | 'from' | 'needs' | 'perSide' | 'reps'> {
  /** What is written down for a set. */
  kind: LogKind;
  /** Decides which weights there are to choose from. */
  tool?: 'dumbbell' | 'barbell' | 'machine';
  /** Jumps and Olympic lifts: few and fast, with a long rest, before everything else. */
  power?: boolean;
  /** Hidden in the first weeks of a program after a birth. */
  notAfterBirth: boolean;
  /** Hidden from 65. */
  notForSeniors: boolean;
}

/** Cardio is one block of time. */
export const cardioMinutes = { suggested: 10, least: 1, most: 60 };

export const powerDose: { reps: Range; rest: number } = { reps: [3, 5], rest: 120 };

type Tool = NonNullable<OwnExtra['tool']>;
type Rest = Partial<Pick<OwnExtra, 'from' | 'needs' | 'perSide' | 'reps' | 'power'>>;
/** Who does not see it: after a birth, from 65, both or nobody. */
type Hidden = 'birth' | 'senior' | 'both' | null;

const extra = (load: Load, kind: LogKind, avoid: string, hidden: Hidden, rest: Rest, tool?: Tool): OwnExtra => ({
  load, kind, tool, ...rest,
  avoid: avoid.split(' ').filter(Boolean) as OwnExtra['avoid'],
  notAfterBirth: hidden === 'birth' || hidden === 'both',
  notForSeniors: hidden === 'senior' || hidden === 'both',
});
const weight = (tool: Tool, avoid: string, hidden: Hidden, rest: Rest = {}) => extra('weight', 'weight', avoid, hidden, { needs: ['gym'], ...rest }, tool);
const light = (tool: Tool, avoid: string, hidden: Hidden, rest: Rest = {}) => extra('light', 'weight', avoid, hidden, { needs: ['gym'], ...rest }, tool);
const body = (avoid: string, hidden: Hidden, rest: Rest = {}) => extra('body', 'reps', avoid, hidden, rest);
const hold = (avoid: string, hidden: Hidden, rest: Rest = {}) => extra('hold', 'time', avoid, hidden, rest);
/** Written down in minutes. */
const cardio = (avoid: string, hidden: Hidden, rest: Rest = {}) => extra('hold', 'clock', avoid, hidden, { ...gym, ...rest });
const band = (avoid: string, rest: Rest = {}) => extra('light', 'reps', avoid, null, { needs: ['gym', 'bands'], ...rest });
const jump = (avoid: string, rest: Rest) => body(avoid, 'both', { power: true, ...rest });
const olympic = () => weight('barbell', everything, 'both', { power: true, ...advanced });

const middle = { from: 'middle' } as const;
const advanced = { from: 'advanced' } as const;
const gym: Rest = { needs: ['gym'] };
/** Also possible at home with dumbbells. */
const dumbbells: Rest = { needs: ['gym', 'dumbbells'] };
const perSide = { perSide: true } as const;
const hard: Rest = { reps: [3, 6] };
const few: Rest = { reps: [5, 8] };

const everything = 'knees hips ankles back neck shoulders wrists';
const legs = 'knees hips ankles';
const press = 'shoulders wrists neck';
const pushUp = 'shoulders wrists neck back';
const pull = 'shoulders neck wrists';
const trunk = 'back neck shoulders';
const hang = 'shoulders wrists back hips';

const table = {
  // Legs and glutes
  thrust: weight('dumbbell', everything, 'both', { ...middle, ...dumbbells }),
  barbellThruster: weight('barbell', everything, 'both', advanced),
  wallBall: light('dumbbell', everything, 'both', middle),
  barbellHackSquat: weight('barbell', 'knees hips ankles back neck wrists', 'birth', advanced),
  dumbbellBulgarianSplitSquat: weight('dumbbell', `${legs} wrists`, 'senior', { ...middle, ...perSide }),
  dumbbellWalkingLunge: weight('dumbbell', `${legs} wrists`, 'senior', { ...middle, ...perSide, ...dumbbells }),
  dumbbellStepUp: weight('dumbbell', `${legs} wrists`, 'senior', { ...middle, ...perSide }),
  goodMorning: weight('barbell', 'back hips neck shoulders wrists', 'both', advanced),
  side: body(legs, null, perSide),
  curtsyLunge: body(legs, 'senior', { ...middle, ...perSide }),
  pistolSquat: body(`${legs} back`, 'senior', { ...advanced, ...perSide }),
  shrimpSquat: body(legs, 'senior', { ...advanced, ...perSide }),
  nordicHamstringCurl: body('knees back', 'senior', { ...advanced, ...hard, ...gym }),
  hipAdductionMachine: light('machine', 'hips', null),
  dumbbellCalfRaise: light('dumbbell', 'ankles wrists', null, dumbbells),
  tibialisRaise: extra('light', 'reps', 'ankles', null, {}),

  // Chest, shoulders and triceps
  incline: weight('dumbbell', press, null),
  declineBarbellBenchPress: weight('barbell', press, 'both', middle),
  declineDumbbellPress: weight('dumbbell', press, 'senior', middle),
  closeGripBenchPress: weight('barbell', press, 'birth', middle),
  barbellOverheadPress: weight('barbell', 'shoulders neck back wrists', 'birth', middle),
  // Only the plates on one end of the bar are written down.
  landminePress: weight('machine', 'shoulders neck back', 'birth', middle),
  inclineDumbbellFly: light('dumbbell', press, null, middle),
  declineDumbbellFly: light('dumbbell', press, 'senior', middle),
  highToLowCableCrossover: light('machine', 'shoulders', null),
  midCableCrossover: light('machine', 'shoulders', null),
  dumbbellPullover: light('dumbbell', press, null, middle),
  cableFrontRaise: light('machine', 'shoulders neck', null),
  uprightRow: light('dumbbell', press, null, { ...middle, ...dumbbells }),
  parallelBarDip: body(press, 'senior', { ...advanced, ...gym }),
  weightedDip: weight('dumbbell', press, 'both', { ...advanced, ...few }),
  benchDip: body('shoulders wrists', 'senior', { ...middle, needs: ['gym', 'chair'] }),
  bodyweightTricepsExtension: body('shoulders wrists back', 'birth', middle),
  weightedPushUp: weight('dumbbell', pushUp, 'both', advanced),
  archerPushUp: body(pushUp, 'both', { ...advanced, ...perSide }),
  pikePushUp: body(pushUp, 'both', middle),
  diveBomberPushUp: body(pushUp, 'both', advanced),
  pseudoPlanchePushUp: body(pushUp, 'both', { ...advanced, ...few }),
  handstandPushUp: body(pushUp, 'both', { ...advanced, ...hard }),
  clapPushUp: jump(pushUp, advanced),
  handstandHold: hold(pushUp, 'both', advanced),
  plancheLean: hold(pushUp, 'both', advanced),

  // Back, biceps and forearms
  // The weight of the machine helps the member, so it is not written down: more of it is not progress.
  assistedPullUp: extra('weight', 'reps', pull, null, gym),
  negativePullUp: body(pull, 'senior', { ...middle, ...hard, ...gym }),
  wideGripPullUp: body(pull, 'senior', { ...advanced, ...few, ...gym }),
  commandoPullUp: body(pull, 'both', { ...advanced, ...few, ...gym }),
  weightedPullUp: weight('dumbbell', pull, 'both', { ...advanced, ...few }),
  weightedChinUp: weight('dumbbell', pull, 'both', { ...advanced, ...few }),
  muscleUp: body(pull, 'both', { ...advanced, ...hard, ...gym }),
  invertedRow: body('shoulders wrists', null, { ...middle, ...gym }),
  scapularPullUp: body(pull, 'senior', { ...middle, ...gym }),
  deadHang: hold('shoulders wrists', null, gym),
  pendlayRow: weight('barbell', 'back hips neck wrists', 'birth', advanced),
  rackPull: weight('barbell', 'back hips neck wrists', 'birth', middle),
  barbellShrug: weight('barbell', 'neck shoulders wrists', 'birth', dumbbells),
  // Curl bars start lighter than the long one, so they have the weights of a machine.
  barbellCurl: light('machine', 'wrists', 'birth'),
  ezBarCurl: light('machine', 'wrists', 'birth'),
  inclineDumbbellCurl: light('dumbbell', 'shoulders wrists', null, middle),
  concentrationCurl: light('dumbbell', 'wrists', null, perSide),
  spiderCurl: light('machine', 'wrists neck', 'birth', middle),
  wristCurl: light('dumbbell', 'wrists', null, dumbbells),
  reverseWristCurl: light('dumbbell', 'wrists', null, dumbbells),

  // Core
  crunch: body('neck back', 'birth'),
  bicycleCrunch: body('neck back', 'birth', perSide),
  sitUp: body('neck back hips', 'both', middle),
  vUp: body('neck back hips', 'both', advanced),
  weightedDeclineSitUp: light('dumbbell', 'neck back hips', 'both', advanced),
  lyingLegRaise: body('back hips', 'both', middle),
  flutterKick: hold('back hips neck', 'both', middle),
  scissorKick: hold('back hips neck', 'both', middle),
  hollowBodyHold: hold(trunk, 'both', middle),
  supermanHold: hold(trunk, 'birth'),
  taps: body(pushUp, 'birth', { ...middle, ...perSide }),
  upDownPlank: body(pushUp, 'both', middle),
  weightedPlank: hold(trunk, 'both', { ...advanced, ...gym }),
  mountainClimber: hold('shoulders wrists back hips knees', 'both', middle),
  crossBodyMountainClimber: hold('shoulders wrists back hips knees', 'both', middle),
  russianTwist: body('back hips neck', 'both', { ...middle, ...perSide }),
  weightedRussianTwist: light('dumbbell', 'back hips neck wrists', 'both', { ...advanced, ...perSide, ...dumbbells }),
  dumbbellSideBend: light('dumbbell', 'back wrists', 'birth', { ...perSide, ...dumbbells }),
  landmineRotation: light('machine', 'back shoulders hips knees wrists', 'both', { ...advanced, ...perSide }),
  hangingKneeRaise: body(hang, 'both', { ...middle, ...gym }),
  raise: body(hang, 'both', { ...advanced, ...gym }),
  weightedHangingLegRaise: light('dumbbell', hang, 'both', advanced),
  toesToBar: body(hang, 'both', { ...advanced, ...few, ...gym }),
  lSit: hold('shoulders wrists hips', 'both', { ...advanced, ...gym }),
  dragonFlag: body(trunk, 'both', { ...advanced, ...hard, ...gym }),

  // Whole body, jumps and cardio
  powerClean: olympic(),
  cleanAndJerk: olympic(),
  snatch: olympic(),
  dumbbellCleanAndPress: weight('dumbbell', 'knees hips back neck shoulders wrists', 'both', { ...middle, ...dumbbells }),
  turkishGetUp: weight('dumbbell', 'knees hips back neck shoulders wrists', 'both', { ...advanced, ...perSide, reps: [3, 5] }),
  medicineBallSlam: light('dumbbell', 'back neck shoulders wrists', 'both', middle),
  jumpSquat: jump(`${legs} back`, middle),
  jumpLunge: jump(`${legs} back`, { ...advanced, ...perSide }),
  tuckJump: jump(`${legs} back`, advanced),
  broadJump: jump(`${legs} back`, middle),
  starJump: jump(`${legs} back shoulders`, middle),
  skaterJump: jump(legs, { ...middle, ...perSide }),
  jumpingJack: hold('knees ankles hips shoulders', 'both'),
  highKnees: hold('knees ankles hips back', 'both'),
  buttKicks: hold('knees ankles', 'both'),
  crabWalk: hold('shoulders wrists knees', 'both', middle),
  inchworm: body('shoulders wrists back', 'both', few),

  // The 31 exercises that the library did not have
  smithMachineSquat: weight('barbell', everything.replace(' wrists', ''), 'birth', middle),
  trapBarDeadlift: weight('barbell', 'back hips knees neck wrists', 'birth', middle),
  kettlebellDeadlift: weight('dumbbell', 'back hips knees wrists', null),
  dumbbellSumoSquat: weight('dumbbell', `${legs} wrists`, null, dumbbells),
  hipThrustMachine: weight('machine', 'back hips', null),
  legPressCalfRaise: weight('machine', 'ankles knees', null),
  backExtension: body('back hips', 'birth', gym),
  frogPump: extra('light', 'reps', 'hips neck', null, {}),
  bandSideWalk: band('hips knees', perSide),
  bandSquat: band(legs),
  inclineChestPressMachine: weight('machine', 'shoulders', null),
  // Like the assisted pull-up: the weight of the machine is help.
  assistedDip: extra('weight', 'reps', press, null, gym),
  bandChestPress: band('shoulders wrists'),
  pushPress: weight('barbell', 'shoulders neck back knees wrists', 'both', advanced),
  oneArmCableRow: weight('machine', '', null, perSide),
  bandPulldown: band('shoulders neck'),
  cableRearDeltFly: light('machine', 'shoulders neck', null),
  reverseCurl: light('machine', 'wrists', null),
  bandCurl: band('wrists'),
  bandTricepsPushdown: band('wrists'),
  cableExternalRotation: light('machine', 'shoulders', null, perSide),
  abWheel: body('back shoulders wrists knees', 'both', { ...advanced, ...gym }),
  pallofPress: light('machine', 'shoulders', null, perSide),
  suitcaseCarry: hold('back wrists neck', 'both', { ...perSide, ...dumbbells }),
  copenhagenPlank: hold('shoulders knees hips back', 'both', { ...advanced, ...perSide, needs: ['gym', 'chair'] }),
  treadmillWalk: cardio('', null),
  bike: cardio('', null),
  rowingMachine: cardio('back wrists', null),
  stairClimber: cardio('knees ankles', null),
  jumpRope: cardio('knees ankles hips back', 'both', middle),
  battleRopes: cardio('shoulders wrists back', 'both', middle),
} satisfies Record<string, OwnExtra>;

export const ownExtras: Record<string, OwnExtra> = table;
/** Done for minutes, without sets. */
export const isCardio = (id: string) => ownExtras[id]?.kind === 'clock';
export const ownExtra = (id: string): OwnExtra | undefined => ownExtras[id];
