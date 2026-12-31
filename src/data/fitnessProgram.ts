import type { Equipment, Goal, Level, Minutes, SoreArea } from '../account/options';
import { localized } from '../i18n/content';
import { exercises, type Exercise } from './exercises';
import { moreExercises, type MoreExercise } from './moreExercises';
import type { Muscle } from './muscles';

// The trainer approved the names and exercises on 24 December 2026, the triceps and the training rules on 25 December. Ask before changing them.
// The readable version of the rules is https://claude.ai/artifact/WSyqiPpyhChx7LK83iybV4, and it has to say the same.
// The exercises and the first doses are in https://claude.ai/artifact/7SoLoNkZE1CDrumMxQr93V.

export type Range = readonly [number, number];

/** What an exercise trains. A workout is a list of these, the most important first. */
export type Slot = 'squat' | 'hinge' | 'glutes' | 'single' | 'calves' | 'push' | 'press' | 'pull' | 'pulldown' | 'rear' | 'arms' | 'triceps' | 'hold' | 'brace' | 'balance'
  // Only in splits that have a day for a part of the body.
  | 'fly' | 'shoulders' | 'side' | 'rearDelt' | 'biceps' | 'extension' | 'quads' | 'hams' | 'gluteSide' | 'carry'
  // The rounds of functional training.
  | 'roundSquat' | 'roundHinge' | 'roundPush' | 'roundPull' | 'roundMove' | 'roundCore';

/** weight: loaded. body: own weight. light: small muscles. hold: counted in seconds. */
export type Load = 'weight' | 'body' | 'light' | 'hold';

export interface ProgramExercise {
  name: string;
  english: string;
  /** Filled in by `localized`. */
  albanian?: string;
  original?: string;
  slug?: string;
  otherSlug?: string;
  /** Each set counts as one full set. */
  main: Muscle[];
  /** Each set counts as half a set. */
  helping: Muscle[];
  load: Load;
  /** Any one of these is enough. Without it, no equipment is needed. */
  needs?: (Equipment | 'gym' | 'home')[];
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

type Known = typeof exercises[keyof typeof exercises];
type More = typeof moreExercises[keyof typeof moreExercises];
const known = ({ name, english, albanian, original, slug, otherSlug, main, helping }: Exercise & Known) => ({ name, english, albanian, original, slug, otherSlug, main, helping });
const more = ({ name, english, albanian, original, slug, otherSlug, main, helping }: MoreExercise & More) => ({ name, english, albanian, original, slug, otherSlug, main, helping });

export const programExercises = localized({
  barbellSquat: { ...known(exercises.squat), load: 'weight', needs: ['gym'], from: 'middle', avoid: ['knees', 'hips', 'ankles', 'back', 'neck', 'shoulders', 'wrists'], barbell: true },
  gobletSquat: { ...known(exercises.goblet), load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['knees', 'hips', 'ankles', 'back', 'wrists'] },
  legPress: { name: 'Shtytje me këmbë në pajisje (leg press)', english: 'Leg press', main: ['quadriceps', 'gluteal'], helping: ['adductors'], load: 'weight', needs: ['gym'], avoid: ['knees', 'hips', 'ankles', 'back'] },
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
  chestMachine: { name: 'Shtytje gjoksi në pajisje', english: 'Chest press machine', main: ['chest'], helping: ['triceps', 'deltoids'], load: 'weight', needs: ['gym'], avoid: ['shoulders'] },
  floorPress: { name: 'Shtytje me pesha dore, shtrirë në dysheme', english: 'Dumbbell floor press', main: ['chest'], helping: ['triceps', 'deltoids'], load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['shoulders', 'neck'] },
  pushUp: { ...known(exercises.push), load: 'body', from: 'middle', avoid: ['shoulders', 'wrists', 'neck', 'back'] },
  kneePushUp: { name: 'Pompa në gjunjë', english: 'Knee push-up', main: ['chest'], helping: ['triceps', 'deltoids'], load: 'body', avoid: ['shoulders', 'wrists', 'neck', 'knees'] },
  wallPushUp: { name: 'Pompa në mur', english: 'Wall push-up', main: ['chest'], helping: ['triceps', 'deltoids'], load: 'body', avoid: ['shoulders', 'wrists'] },
  overheadPress: { ...known(exercises.press), load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['shoulders', 'neck', 'back'] },
  bandPress: { name: 'Shtytje mbi kokë me shirit', english: 'Band overhead press', main: ['deltoids'], helping: ['triceps'], load: 'light', needs: ['bands'], avoid: ['shoulders', 'neck', 'back'] },
  pullUp: { ...known(exercises.pullup), load: 'weight', reps: [5, 8], needs: ['gym'], from: 'advanced', avoid: ['shoulders', 'neck', 'wrists'] },
  latPulldown: { name: 'Tërheqje poshtë në kabllo (lat pulldown)', english: 'Lat pulldown', main: ['upper-back'], helping: ['biceps'], load: 'weight', needs: ['gym'], avoid: ['shoulders', 'neck'] },
  barbellRow: { ...known(exercises.row), load: 'weight', needs: ['gym'], from: 'middle', avoid: ['back', 'neck', 'wrists'], barbell: true },
  cableRow: { name: 'Tërheqje ulur në kabllo', english: 'Seated cable row', main: ['upper-back'], helping: ['biceps', 'trapezius'], load: 'weight', needs: ['gym'], avoid: [] },
  dumbbellRow: { name: 'Tërheqje me një dorë, me peshë dore', english: 'One-arm dumbbell row', main: ['upper-back'], helping: ['biceps', 'trapezius'], load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['back', 'neck', 'wrists'], perSide: true },
  bandRow: { ...known(exercises.brow), load: 'light', needs: ['bands'], avoid: [] },
  bandApart: { ...known(exercises.apart), load: 'light', needs: ['bands'], avoid: ['shoulders'] },
  proneRaise: { name: 'Ngritje e krahëve, shtrirë në bark', english: 'Prone Y raise', main: ['upper-back'], helping: ['deltoids', 'trapezius'], load: 'light', avoid: ['shoulders', 'neck', 'back'] },
  curl: { ...known(exercises.curl), load: 'light', needs: ['gym', 'dumbbells'], avoid: ['wrists'] },
  triceps: { ...known(exercises.tri), load: 'light', needs: ['gym'], avoid: ['wrists'] },
  plank: { ...known(exercises.plank), load: 'hold', avoid: ['shoulders', 'back', 'neck'] },
  sidePlank: { name: 'Dërrasa anash', english: 'Side plank', main: ['obliques', 'abs'], helping: ['deltoids'], load: 'hold', from: 'middle', avoid: ['shoulders', 'neck', 'back'], perSide: true },
  deadBug: { name: 'Krah e këmbë të kundërta, shtrirë (dead bug)', english: 'Dead bug', main: ['abs'], helping: ['obliques'], load: 'body', avoid: ['neck'], perSide: true },
  birdDog: { name: 'Krah e këmbë të kundërta, në gjunjë (bird dog)', english: 'Bird dog', main: ['abs', 'lower-back'], helping: ['gluteal'], load: 'body', avoid: ['wrists', 'knees'], perSide: true },

  // Added on 25 December 2026 so that members with the same answers get different programs. The trainer approved them the same day.
  barbellFrontSquat: { ...more(moreExercises.barbellFrontSquat), load: 'weight', needs: ['gym'], from: 'advanced', avoid: ['knees', 'hips', 'ankles', 'back', 'neck', 'shoulders', 'wrists'], barbell: true },
  hackSquatMachine: { ...more(moreExercises.hackSquatMachine), load: 'weight', needs: ['gym'], avoid: ['knees', 'hips', 'ankles', 'back', 'neck', 'shoulders'] },
  dumbbellReverseLunge: { ...more(moreExercises.dumbbellReverseLunge), load: 'weight', needs: ['gym', 'dumbbells'], avoid: ['knees', 'hips', 'ankles', 'wrists'], perSide: true },
  dumbbellLateralRaise: { ...more(moreExercises.dumbbellLateralRaise), load: 'light', needs: ['gym', 'dumbbells'], avoid: ['shoulders', 'neck', 'wrists'] },
  sumoSquat: { ...more(moreExercises.sumoSquat), load: 'body', avoid: ['knees', 'hips', 'ankles'] },
  narrowStanceSquat: { ...more(moreExercises.narrowStanceSquat), load: 'body', avoid: ['knees', 'hips', 'ankles'] },
  sumoDeadlift: { ...more(moreExercises.sumoDeadlift), load: 'weight', needs: ['gym'], from: 'advanced', avoid: ['back', 'hips', 'knees', 'neck', 'wrists'], barbell: true },
  stiffLeggedDeadlift: { ...more(moreExercises.stiffLeggedDeadlift), load: 'weight', needs: ['gym'], from: 'middle', avoid: ['back', 'hips', 'neck', 'wrists'], barbell: true },
  cablePullThrough: { ...more(moreExercises.cablePullThrough), load: 'weight', needs: ['gym'], avoid: ['back', 'hips'] },
  weightedGluteBridge: { ...more(moreExercises.weightedGluteBridge), load: 'weight', needs: ['gym'], avoid: ['back', 'hips', 'neck'] },
  singleLegRomanianDeadlift: { ...more(moreExercises.singleLegRomanianDeadlift), load: 'body', from: 'middle', avoid: ['back', 'hips', 'knees', 'ankles'], perSide: true },
  hipAbductionMachine: { ...more(moreExercises.hipAbductionMachine), load: 'light', needs: ['gym'], avoid: ['hips'] },
  cableGluteKickback: { ...more(moreExercises.cableGluteKickback), load: 'light', needs: ['gym'], avoid: ['back', 'hips'], perSide: true },
  donkeyKick: { ...more(moreExercises.donkeyKick), load: 'light', avoid: ['wrists', 'knees', 'back', 'hips'], perSide: true },
  fireHydrant: { ...more(moreExercises.fireHydrant), load: 'light', avoid: ['wrists', 'knees', 'hips'], perSide: true },
  clamshell: { ...more(moreExercises.clamshell), load: 'light', avoid: ['hips'], perSide: true },
  forwardLunge: { ...more(moreExercises.forwardLunge), load: 'body', avoid: ['knees', 'hips', 'ankles'], perSide: true },
  walkingLunge: { ...more(moreExercises.walkingLunge), load: 'body', from: 'middle', avoid: ['knees', 'hips', 'ankles'], perSide: true },
  stepUp: { ...more(moreExercises.stepUp), load: 'body', needs: ['gym'], avoid: ['knees', 'hips', 'ankles'], perSide: true },
  seatedCalfRaise: { ...more(moreExercises.seatedCalfRaise), load: 'light', needs: ['gym'], avoid: ['ankles', 'knees'] },
  singleLegCalfRaise: { ...more(moreExercises.singleLegCalfRaise), load: 'light', from: 'middle', avoid: ['ankles'], perSide: true },
  dumbbellBenchPress: { ...more(moreExercises.dumbbellBenchPress), load: 'weight', needs: ['gym'], avoid: ['shoulders', 'wrists', 'neck'] },
  inclineBarbellBenchPress: { ...more(moreExercises.inclineBarbellBenchPress), load: 'weight', needs: ['gym'], from: 'middle', avoid: ['shoulders', 'wrists', 'neck'], barbell: true },
  smithMachineBenchPress: { ...more(moreExercises.smithMachineBenchPress), load: 'weight', needs: ['gym'], from: 'middle', avoid: ['shoulders', 'wrists', 'neck'], barbell: true },
  wideGripPushUp: { ...more(moreExercises.wideGripPushUp), load: 'body', from: 'middle', avoid: ['shoulders', 'wrists', 'neck', 'back'] },
  declinePushUp: { ...more(moreExercises.declinePushUp), load: 'body', needs: ['chair', 'gym'], from: 'advanced', avoid: ['shoulders', 'wrists', 'neck', 'back'] },
  inclinePushUp: { ...more(moreExercises.inclinePushUp), load: 'body', needs: ['chair', 'gym'], avoid: ['shoulders', 'wrists', 'neck', 'back'] },
  seatedDumbbellPress: { ...more(moreExercises.seatedDumbbellPress), load: 'weight', needs: ['gym'], avoid: ['shoulders', 'neck', 'back'] },
  arnoldPress: { ...more(moreExercises.arnoldPress), load: 'weight', needs: ['gym'], from: 'middle', avoid: ['shoulders', 'neck', 'back'] },
  machineShoulderPress: { ...more(moreExercises.machineShoulderPress), load: 'weight', needs: ['gym'], avoid: ['shoulders', 'neck', 'back'] },
  chinUp: { ...more(moreExercises.chinUp), load: 'weight', reps: [5, 8], needs: ['gym'], from: 'advanced', avoid: ['shoulders', 'neck', 'wrists'] },
  neutralGripPullUp: { ...more(moreExercises.neutralGripPullUp), load: 'weight', reps: [5, 8], needs: ['gym'], from: 'advanced', avoid: ['shoulders', 'neck', 'wrists'] },
  closeGripLatPulldown: { ...more(moreExercises.closeGripLatPulldown), load: 'weight', needs: ['gym'], avoid: ['shoulders', 'neck'] },
  neutralGripLatPulldown: { ...more(moreExercises.neutralGripLatPulldown), load: 'weight', needs: ['gym'], avoid: ['shoulders', 'neck'] },
  reverseGripLatPulldown: { ...more(moreExercises.reverseGripLatPulldown), load: 'weight', needs: ['gym'], avoid: ['shoulders', 'neck', 'wrists'] },
  underhandBarbellRow: { ...more(moreExercises.underhandBarbellRow), load: 'weight', needs: ['gym'], from: 'middle', avoid: ['back', 'neck', 'wrists'], barbell: true },
  tBarRow: { ...more(moreExercises.tBarRow), load: 'weight', needs: ['gym'], from: 'middle', avoid: ['back', 'neck', 'wrists'], barbell: true },
  machineRow: { ...more(moreExercises.machineRow), load: 'weight', needs: ['gym'], avoid: [] },
  chestSupportedDumbbellRow: { ...more(moreExercises.chestSupportedDumbbellRow), load: 'weight', needs: ['gym'], avoid: ['neck', 'wrists'] },
  supermanPull: { ...more(moreExercises.supermanPull), load: 'light', avoid: ['shoulders', 'neck', 'back'] },
  towelDoorRow: { ...more(moreExercises.towelDoorRow), load: 'light', needs: ['home'], avoid: ['shoulders', 'wrists', 'back'] },
  hammerCurl: { ...more(moreExercises.hammerCurl), load: 'light', needs: ['gym', 'dumbbells'], avoid: ['wrists'] },
  cableCurl: { ...more(moreExercises.cableCurl), load: 'light', needs: ['gym'], avoid: ['wrists'] },
  preacherCurl: { ...more(moreExercises.preacherCurl), load: 'light', needs: ['gym'], avoid: ['wrists'] },
  ropePushdown: { ...more(moreExercises.ropePushdown), load: 'light', needs: ['gym'], avoid: ['wrists'] },
  overheadTricepsExtension: { ...more(moreExercises.overheadTricepsExtension), load: 'light', needs: ['gym'], avoid: ['wrists', 'shoulders', 'neck'] },
  skullCrusher: { ...more(moreExercises.skullCrusher), load: 'light', needs: ['gym'], from: 'middle', avoid: ['wrists', 'shoulders', 'neck'] },
  highPlank: { ...more(moreExercises.highPlank), load: 'hold', avoid: ['shoulders', 'wrists', 'back', 'neck'] },
  reverseCrunch: { ...more(moreExercises.reverseCrunch), load: 'body', avoid: ['back', 'neck', 'hips'] },
  heelTouch: { ...more(moreExercises.heelTouch), load: 'body', avoid: ['back', 'neck'] },

  // Added on 26 December 2026 for the splits, which have days for one part of the body. The trainer still has to approve them for programs.
  pecDeck: { ...more(moreExercises.pecDeck), load: 'light', needs: ['gym'], avoid: ['shoulders'] },
  dumbbellFly: { ...more(moreExercises.dumbbellFly), load: 'light', needs: ['gym'], avoid: ['shoulders', 'wrists', 'neck'] },
  cableLateralRaise: { ...more(moreExercises.cableLateralRaise), load: 'light', needs: ['gym'], avoid: ['shoulders', 'neck', 'wrists'], perSide: true },
  reversePecDeck: { ...more(moreExercises.reversePecDeck), load: 'light', needs: ['gym'], avoid: ['shoulders'] },
  bentOverRearDeltFly: { ...more(moreExercises.bentOverRearDeltFly), load: 'light', needs: ['gym', 'dumbbells'], avoid: ['shoulders', 'neck', 'back', 'wrists'] },
  facePull: { ...more(moreExercises.facePull), load: 'light', needs: ['gym'], avoid: ['shoulders', 'neck'] },
  dumbbellTricepsKickback: { ...more(moreExercises.dumbbellTricepsKickback), load: 'light', needs: ['gym', 'dumbbells'], avoid: ['shoulders', 'back', 'wrists'], perSide: true },
  legExtension: { ...more(moreExercises.legExtension), load: 'light', needs: ['gym'], avoid: ['knees'] },
  seatedLegCurl: { ...more(moreExercises.seatedLegCurl), load: 'light', needs: ['gym'], avoid: ['knees'] },
  lyingLegCurl: { ...more(moreExercises.lyingLegCurl), load: 'light', needs: ['gym'], avoid: ['knees', 'back', 'neck'] },
  farmersWalk: { ...more(moreExercises.farmersWalk), load: 'hold', needs: ['gym', 'dumbbells'], avoid: ['back', 'neck', 'shoulders', 'wrists', 'hips', 'knees', 'ankles'] },

  // Only in the rounds of functional training.
  march: { ...known(exercises.march), load: 'hold', avoid: [] },
  bearCrawl: { ...more(moreExercises.bearCrawl), load: 'hold', avoid: ['shoulders', 'wrists', 'knees', 'back', 'neck'] },
  kettlebellSwing: { ...more(moreExercises.kettlebellSwing), load: 'weight', needs: ['gym'], from: 'middle', avoid: ['back', 'hips', 'shoulders', 'neck', 'wrists'] },
  boxJump: { ...more(moreExercises.boxJump), load: 'body', needs: ['gym'], from: 'advanced', avoid: ['knees', 'hips', 'ankles', 'back'] },
  burpee: { ...more(moreExercises.burpee), load: 'body', from: 'advanced', avoid: ['shoulders', 'wrists', 'neck', 'knees', 'hips', 'ankles', 'back'] },
} satisfies Record<string, ProgramExercise>);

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
  fly: ['pecDeck', 'dumbbellFly'],
  shoulders: ['machineShoulderPress', 'seatedDumbbellPress', 'arnoldPress', 'overheadPress'],
  side: ['dumbbellLateralRaise', 'cableLateralRaise'],
  rearDelt: ['reversePecDeck', 'bentOverRearDeltFly', 'facePull', 'bandApart', 'proneRaise'],
  biceps: ['curl', 'hammerCurl', 'cableCurl', 'preacherCurl'],
  extension: ['triceps', 'overheadTricepsExtension', 'ropePushdown', 'skullCrusher', 'dumbbellTricepsKickback'],
  quads: ['legExtension'],
  hams: ['seatedLegCurl', 'lyingLegCurl'],
  gluteSide: ['hipAbductionMachine', 'sideLeg', 'clamshell', 'fireHydrant', 'donkeyKick'],
  carry: ['farmersWalk', 'plank', 'deadBug', 'birdDog'],
  // The approved exercises first, then some that count as equally good in Fitnes and need no machine.
  roundSquat: ['bodySquat', 'gobletSquat', 'lunge', 'stepUp', 'chairSquat', 'sumoSquat', 'forwardLunge', 'dumbbellReverseLunge'],
  roundHinge: ['bridge', 'rdl', 'kettlebellSwing', 'singleBridge', 'donkeyKick', 'singleLegRomanianDeadlift'],
  roundPush: ['pushUp', 'kneePushUp', 'overheadPress', 'wideGripPushUp', 'inclinePushUp', 'bandPress', 'wallPushUp'],
  roundPull: ['dumbbellRow', 'bandRow', 'supermanPull', 'bandApart', 'proneRaise'],
  roundMove: ['farmersWalk', 'bearCrawl', 'march'],
  roundCore: ['plank', 'birdDog', 'deadBug', 'highPlank', 'heelTouch'],
};

/** Equally good exercises for the same muscles. The member's number decides which one they get, so members with the same answers train differently. */
export const equals: Partial<Record<ProgramExerciseId, ProgramExerciseId[]>> = {
  barbellSquat: ['barbellFrontSquat', 'legPress', 'hackSquatMachine'],
  gobletSquat: ['legPress', 'hackSquatMachine', 'dumbbellReverseLunge', 'sumoSquat'],
  legPress: ['hackSquatMachine'],
  pauseSquat: ['sumoSquat', 'narrowStanceSquat'],
  chairSquat: ['sumoSquat', 'narrowStanceSquat'],
  bodySquat: ['sumoSquat', 'narrowStanceSquat'],
  deadlift: ['sumoDeadlift'],
  rdl: ['stiffLeggedDeadlift', 'cablePullThrough', 'singleLegRomanianDeadlift', 'bridge'],
  hipThrust: ['weightedGluteBridge', 'cablePullThrough'],
  singleBridge: ['singleLegRomanianDeadlift', 'donkeyKick'],
  bridge: ['hipAbductionMachine', 'cableGluteKickback', 'donkeyKick', 'clamshell', 'fireHydrant'],
  splitSquat: ['walkingLunge', 'forwardLunge', 'stepUp'],
  lunge: ['forwardLunge', 'walkingLunge', 'stepUp'],
  sideLeg: ['clamshell', 'fireHydrant', 'donkeyKick'],
  calfRaise: ['seatedCalfRaise', 'singleLegCalfRaise'],
  bench: ['dumbbellBenchPress', 'inclineBarbellBenchPress', 'smithMachineBenchPress'],
  chestMachine: ['dumbbellBenchPress', 'floorPress'],
  floorPress: ['pushUp', 'wideGripPushUp', 'kneePushUp', 'inclinePushUp'],
  pushUp: ['wideGripPushUp', 'declinePushUp'],
  kneePushUp: ['inclinePushUp'],
  overheadPress: ['seatedDumbbellPress', 'machineShoulderPress', 'arnoldPress', 'dumbbellLateralRaise'],
  pullUp: ['chinUp', 'neutralGripPullUp'],
  latPulldown: ['closeGripLatPulldown', 'neutralGripLatPulldown', 'reverseGripLatPulldown'],
  barbellRow: ['underhandBarbellRow', 'tBarRow'],
  cableRow: ['machineRow', 'chestSupportedDumbbellRow', 'dumbbellRow'],
  dumbbellRow: ['bandRow', 'towelDoorRow', 'proneRaise'],
  bandRow: ['bandApart', 'towelDoorRow'],
  bandApart: ['proneRaise', 'supermanPull'],
  proneRaise: ['supermanPull', 'towelDoorRow'],
  curl: ['hammerCurl', 'cableCurl', 'preacherCurl'],
  triceps: ['ropePushdown', 'overheadTricepsExtension', 'skullCrusher'],
  plank: ['highPlank', 'deadBug', 'reverseCrunch'],
  sidePlank: ['birdDog', 'deadBug', 'heelTouch'],
  deadBug: ['birdDog', 'reverseCrunch', 'heelTouch'],
  birdDog: ['deadBug', 'reverseCrunch'],
  pecDeck: ['dumbbellFly'],
  machineShoulderPress: ['seatedDumbbellPress', 'arnoldPress'],
  dumbbellLateralRaise: ['cableLateralRaise'],
  reversePecDeck: ['bentOverRearDeltFly', 'facePull'],
  bentOverRearDeltFly: ['facePull', 'reversePecDeck'],
  hammerCurl: ['cableCurl', 'preacherCurl'],
  overheadTricepsExtension: ['ropePushdown', 'skullCrusher', 'dumbbellTricepsKickback'],
  seatedLegCurl: ['lyingLegCurl'],
  hipAbductionMachine: ['cableGluteKickback', 'clamshell', 'sideLeg'],
};

/** Exercises that the trainer approved in the admin panel, beside the one they can replace. Filled in by lib/programChanges.ts. */
export const added: Partial<Record<ProgramExerciseId, ProgramExerciseId[]>> = {};

/** The harder version of exercises without weights. Members move on after reaching the highest number in two workouts in a row. */
export const harderVersion: Partial<Record<ProgramExerciseId, ProgramExerciseId>> = {
  wallPushUp: 'kneePushUp',
  kneePushUp: 'pushUp',
  inclinePushUp: 'pushUp',
  chairSquat: 'bodySquat',
  bodySquat: 'pauseSquat',
  sumoSquat: 'pauseSquat',
  narrowStanceSquat: 'pauseSquat',
  bridge: 'singleBridge',
  lunge: 'splitSquat',
  forwardLunge: 'splitSquat',
};

/** Slots that get another exercise every 8 weeks. The main exercises stay. */
export const changingSlots: Slot[] = ['hold', 'brace', 'balance', 'rear'];

/** Left out in the first weeks after giving birth. */
export const notAfterBirth: ProgramExerciseId[] = ['plank', 'highPlank', 'sidePlank', 'reverseCrunch', 'heelTouch', 'proneRaise', 'supermanPull', 'singleBridge', 'farmersWalk', 'bearCrawl', 'kettlebellSwing', 'boxJump', 'burpee'];
/** Left out from 65, because they are hard to balance. */
export const notForSeniors: ProgramExerciseId[] = ['narrowStanceSquat', 'walkingLunge', 'singleLegRomanianDeadlift', 'singleLegCalfRaise', 'farmersWalk', 'bearCrawl', 'kettlebellSwing', 'boxJump', 'burpee'];

/** Repetitions and rest for loaded exercises. A beginner gets the beginner row, whatever the goal. */
export const weightDoses: Record<'beginner' | Goal, { reps: Range; rest: number }> = {
  beginner: { reps: [10, 12], rest: 60 },
  fitness: { reps: [10, 12], rest: 60 },
  weight: { reps: [12, 15], rest: 45 },
  strength: { reps: [5, 6], rest: 120 },
  muscle: { reps: [8, 12], rest: 90 },
  swim: { reps: [10, 12], rest: 60 },
};

/** The numbers above, also after the admin panel changed them. For workouts too short for the new ones. */
export const firstWeightDoses: Readonly<typeof weightDoses> = structuredClone(weightDoses);

/** In the first weeks from 40, and always from 65. */
export const gentleReps: Range = [10, 15];
export const afterBirthReps: Range = [12, 15];
/** From 65, everyone rests fully between sets. */
export const seniorRest = { weight: 90, other: 60 };

export const GENTLE_AGE = 40;
export const SENIOR_AGE = 65;

export const bodyReps: Record<Level, Range> = { beginner: [8, 12], middle: [10, 12], advanced: [12, 15] };
export const perSideReps: Range = [8, 10];
export const lightReps: Range = [12, 15];
export const holdSeconds: Record<Level, number> = { beginner: 20, middle: 30, advanced: 45 };

/** Heavy sets need a long rest, so in a circuit the strength goal uses these instead. */
export const circuitStrengthReps: Range = [8, 10];

/** Everyone starts from `usual`. Time left over adds sets up to `most`, for muscles below their weekly number. */
export const setsByLevel: Record<Level, { usual: number; most: number }> = {
  beginner: { usual: 2, most: 3 },
  middle: { usual: 3, most: 4 },
  advanced: { usual: 3, most: 4 },
};
/** More sets of one exercise for members who want muscle. */
export const MUSCLE_MOST_SETS = 5;
/** Small exercises, which start with fewer sets for members who want muscle, to leave time for the big muscles. */
export const smallSlots: Slot[] = ['calves', 'rear', 'arms', 'triceps', 'hold', 'brace', 'balance', 'fly', 'side', 'rearDelt', 'biceps', 'extension', 'quads', 'hams', 'gluteSide', 'carry'];
/** Up to this many minutes, members who want muscle only train the big muscles. */
export const ONLY_BIG_MINUTES = 30;
export const FEWEST_SETS = 2;

/** Weekly sets for each big muscle, when the time allows it. */
export const weeklySets: Record<'beginner' | 'muscleAdvanced' | Goal, number> = {
  beginner: 8, fitness: 8, weight: 8, strength: 9, swim: 8, muscle: 12, muscleAdvanced: 16,
};
export const bigMuscles: Muscle[] = ['chest', 'upper-back', 'quadriceps', 'hamstring', 'gluteal', 'deltoids'];
/** Weekly sets for the other muscles. */
export const SMALL_WEEKLY_SETS = 6;

/** Minutes of cardio a week for members who want to lose weight. Everyone else sees the goal as advice. */
export const cardio = { start: 60, more: 15, goal: 150, afterBirth: 120 };
/** From this BMI, cardio is low-impact. */
export const LOW_IMPACT_BMI = 30;

/** Weight goes up in kilograms after two good workouts in a row, less for beginners and more for the legs. */
export const weightSteps = {
  beginner: { upper: [1, 2], legs: [4, 5] },
  trained: { upper: [2, 4], legs: [7, 9] },
} satisfies Record<string, Record<'upper' | 'legs', Range>>;
/** What is left of the weight when it was too heavy, and after a break. */
export const lighter = { down: 0.9, break: 0.8 };

/** Rest for everything that is not loaded. */
export const SHORT_REST = 45;
/** Workouts up to this long go round in a circuit, with a short rest after each exercise. */
export const CIRCUIT_MINUTES = 20;
export const CIRCUIT_REST = 20;

export const warmUpMinutes: Record<Minutes, number> = { 10: 2, 20: 3, 30: 4, 45: 5 };
export const coolDownMinutes: Record<Minutes, number> = { 10: 1, 20: 2, 30: 3, 45: 5 };
/** What is left for the exercises. The time for stretches comes on top of the minutes the member chose, so nobody loses a set. */
export const exerciseMinutes: Record<Minutes, number> = { 10: 8, 20: 16, 30: 24, 45: 37 };

export const MIN_EXERCISES = 3;
export const MAX_EXERCISES = 6;
