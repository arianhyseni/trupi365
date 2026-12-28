import type { Phase, Tempo } from '../lib/movement';

/** Seconds for the two halves of a repetition with a weight. Only the figures use them, members don't see them. From an idea that the trainer accepted, so ask before changing them. */
export const liftRhythm = { lift: [1, 2], lower: [3, 4] } as const;

/** The two halves of a repetition: the weight goes up, or it comes back. */
export type Half = 'lift' | 'lower';

const lowerFirst = `barbellSquat gobletSquat legPress rdl bench floorPress barbellFrontSquat hackSquatMachine barbellHackSquat smithMachineSquat
  dumbbellSumoSquat dumbbellReverseLunge dumbbellBulgarianSplitSquat stiffLeggedDeadlift goodMorning dumbbellBenchPress inclineBarbellBenchPress
  smithMachineBenchPress closeGripBenchPress incline declineBarbellBenchPress declineDumbbellPress skullCrusher dumbbellFly inclineDumbbellFly
  declineDumbbellFly dumbbellPullover weightedDip weightedPushUp dumbbellSideBend`;

const liftFirst = `deadlift sumoDeadlift trapBarDeadlift kettlebellDeadlift rackPull hipThrust hipThrustMachine weightedGluteBridge cablePullThrough
  cableGluteKickback hipAbductionMachine hipAdductionMachine legExtension seatedLegCurl lyingLegCurl seatedCalfRaise dumbbellCalfRaise
  legPressCalfRaise dumbbellStepUp chestMachine inclineChestPressMachine pecDeck highToLowCableCrossover lowToHighCableCrossover midCableCrossover
  overheadPress barbellOverheadPress seatedDumbbellPress arnoldPress machineShoulderPress landminePress dumbbellLateralRaise cableLateralRaise
  dumbbellFrontRaise cableFrontRaise uprightRow reversePecDeck bentOverRearDeltFly cableRearDeltFly facePull cableExternalRotation
  latPulldown closeGripLatPulldown neutralGripLatPulldown reverseGripLatPulldown straightArmPulldown weightedPullUp weightedChinUp
  barbellRow underhandBarbellRow pendlayRow tBarRow dumbbellRow chestSupportedDumbbellRow cableRow oneArmCableRow machineRow barbellShrug
  curl hammerCurl cableCurl preacherCurl barbellCurl ezBarCurl inclineDumbbellCurl concentrationCurl spiderCurl reverseCurl wristCurl reverseWristCurl
  triceps ropePushdown overheadTricepsExtension dumbbellTricepsKickback cableCrunch weightedDeclineSitUp weightedHangingLegRaise`;

const ids = (text: string) => text.split(/\s+/);

/** The exercises that are lifted and lowered slowly with a weight. Fast lifts, holds, carries and turns are left out on purpose. */
export const firstHalves: Record<string, Half> = Object.fromEntries([
  ...ids(lowerFirst).map((id) => [id, 'lower']),
  ...ids(liftFirst).map((id) => [id, 'lift']),
]);

/** The speed of a figure in this rhythm. It keeps its own pauses. */
export function inRhythm(tempo: Tempo, first: Half): Tempo {
  const { down, up } = tempo;
  const within = (seconds: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, seconds));
  // `down` is the way there and `up` the way back, whichever of the two is the lift.
  return first === 'lift'
    ? { ...tempo, down: within(down, liftRhythm.lift), up: within(up, liftRhythm.lower) }
    : { ...tempo, down: within(down, liftRhythm.lower), up: within(up, liftRhythm.lift) };
}

/** Whether the weight is on its way up or down, also in the pause that follows. */
export const halfAt = (phase: Phase, first: Half): Half =>
  (phase === 'down' || phase === 'hold') === (first === 'lift') ? 'lift' : 'lower';
