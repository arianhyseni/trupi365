import { SWIM_PLAN, activityOf } from '../data/activities';
import { workoutName } from '../data/plans';
import { t } from '../i18n';
import type { SavedWorkout } from './training';

// Six weeks in the pool, from 10 to 18 minutes without a stop. The idea is from a plan of U.S. Masters Swimming,
// but the swims are our own, in meters. The trainer still has to check them.

export const SWIMS_A_WEEK = 3;
/** Who the program is for: 100 m without a stop, in about this many seconds. */
export const ENTRY_SECONDS = 165;
/** For the length of a swim. Kicking and easy swimming are slower than the 100 m above. */
const SECONDS_PER_100 = 180;

export type PieceKind = 'warm' | 'kick' | 'swim' | 'faster' | 'long' | 'cool';
/** Meters swum some times with a rest after each, or minutes without a stop. */
export type Piece = { kind: PieceKind; times: number; meters: number; rest: number } | { kind: 'long'; minutes: number };

const part = (kind: PieceKind, times: number, meters: number, rest = 0): Piece => ({ kind, times, meters, rest });
const warm = part('warm', 1, 100);
const cool = part('cool', 1, 100);

/** What changes from week to week. Every length fits a pool of 25 m. */
const weeks: { kicks: number; fifties: number; far: [times: number, meters: number]; minutes: number }[] = [
  { kicks: 4, fifties: 6, far: [3, 100], minutes: 10 },
  { kicks: 4, fifties: 8, far: [4, 100], minutes: 10 },
  { kicks: 6, fifties: 8, far: [3, 150], minutes: 12 },
  { kicks: 6, fifties: 10, far: [3, 200], minutes: 14 },
  { kicks: 8, fifties: 10, far: [2, 300], minutes: 16 },
  { kicks: 6, fifties: 8, far: [3, 200], minutes: 18 },
];

/** Six weeks with three swims each: legs and short pieces, longer pieces, and swimming without a stop. */
export const swimWeeks: Piece[][][] = weeks.map(({ kicks, fifties, far, minutes }) => [
  [warm, part('kick', kicks, 25, 20), part('swim', fifties, 50, 20), cool],
  [warm, part('faster', 4, 25, 15), part('swim', ...far, 30), cool],
  [warm, part('swim', 4, 50, 20), { kind: 'long', minutes }, cool],
]);

export const LAST_SWIM = swimWeeks.length * SWIMS_A_WEEK;
/** The minutes without a stop in a week, from 1. */
export const longestSwim = (week: number) => weeks[week - 1].minutes;
/** The week and the swim inside it, both from 1. */
export const swimPlace = (step: number) => ({ week: Math.ceil(step / SWIMS_A_WEEK), swim: ((step - 1) % SWIMS_A_WEEK) + 1 });
export const swimStep = (week: number, swim: number) => (week - 1) * SWIMS_A_WEEK + swim;
export const piecesOf = (step: number) => swimWeeks[swimPlace(step).week - 1][swimPlace(step).swim - 1];

/** The meters that are fixed, without the minutes swum without a stop. */
export const swimMeters = (step: number) => piecesOf(step).reduce((sum, p) => sum + ('meters' in p ? p.times * p.meters : 0), 0);
/** About how long it takes, to the next five minutes. */
export function swimMinutes(step: number): number {
  const seconds = piecesOf(step).reduce((sum, p) => sum + ('meters' in p ? p.times * ((p.meters / 100) * SECONDS_PER_100 + p.rest) : p.minutes * 60), 0);
  return Math.ceil(seconds / 300) * 5;
}

/** The last swim that was done, or 0. After repeating a week, the member goes on from there. */
export const lastSwim = (workouts: SavedWorkout[]) => workouts.flatMap((w) => w.exercises.flatMap((e) => (e.id === SWIM_PLAN && e.step) || []))[0] ?? 0;
export const nextSwim = (last: number) => Math.min(last + 1, LAST_SWIM);

/** "4 × 50 m" or "10 min". */
export const amountOf = (piece: Piece): string => ('meters' in piece ? `${piece.times > 1 ? `${piece.times} × ` : ''}${piece.meters}\u00a0m` : `${piece.minutes}\u00a0min`);

const how: Record<PieceKind, string> = {
  warm: t('Noto lehtë për ngrohje.'),
  kick: t('Vetëm me këmbë, me dërrasë noti.'),
  swim: t('Ritëm i qetë, i njëjtë nga fillimi në fund.'),
  faster: t('Çdo herë pak më shpejt se herën e kaluar.'),
  long: t('Pa ndalur dhe ngadalë. Ndiqe kohën në orën e pishinës.'),
  cool: t('Noto lehtë për qetësim.'),
};
export const howOf = ({ kind }: Piece) => how[kind];

export const swimPlanName = () => workoutName(activityOf(SWIM_PLAN)!.name);
