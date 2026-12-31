import {
  MOVE_SECONDS, ONE_HALF, SENIOR_COOL_DOWN, easySeconds, legMuscles, stretchCount, stretchLists, stretchMoves, stretchSeconds, upperMuscles, warmUpLists, warmUpMoves, warmUpSpares,
  type Day, type GuideMove,
} from '../data/warmUpCoolDown';
import { lowSteps } from '../data/aerobicsProgram';
import { musclesOf } from '../data/logging';
import type { Muscle } from '../data/muscles';
import { t } from '../i18n';
import type { Segment } from './aerobics';
import type { Stage } from './program';

/** Minutes before and after the exercises. */
export interface GuideMinutes { warmUp: number; coolDown: number }
type Member = Pick<Stage, 'sore' | 'senior'>;

export const coolDownFor = (minutes: number, senior: boolean) => (senior ? Math.max(minutes, SENIOR_COOL_DOWN) : minutes);

/** Which half of the body a workout trains, by the sets of its exercises. Without any, the whole body. */
export function dayOf(exercises: { id: string; sets: unknown[] }[]): Day {
  const setsFor = (muscles: Muscle[]) => exercises.reduce((sum, { id, sets }) => sum + (musclesOf(id)?.main.some((m) => muscles.includes(m)) ? sets.length : 0), 0);
  const legs = setsFor(legMuscles);
  const upper = setsFor(upperMuscles);
  if (legs + upper === 0) return 'whole';
  if (legs / (legs + upper) >= ONE_HALF) return 'legs';
  return upper / (legs + upper) >= ONE_HALF ? 'upper' : 'whole';
}

function choose<Id extends string>(moves: Record<Id, GuideMove>, ids: Id[], count: number, { sore, senior }: Member): Id[] {
  const fit = [...new Set(ids)].filter((id) => !moves[id].avoid.some((area) => sore.includes(area)) && !(senior && moves[id].notForSeniors));
  // With pain in many places the ones that are left come again.
  return Array.from({ length: count }, (_, i) => fit[i % fit.length]);
}

/** One move, in two pieces when something changes halfway. */
function pieces(part: Segment['part'], kind: Segment['kind'], id: string, { name, how, halves, secondFigure, balance }: GuideMove, seconds: number, senior: boolean): Segment[] {
  const words = balance && senior ? `${how} ${t('Qëndro pranë një muri ose karrigeje.')}` : how;
  const piece = { part, kind, id, name, how: words };
  if (!halves) return [{ ...piece, seconds }];
  const half = { ...piece, seconds: seconds / 2 };
  return [{ ...half, note: halves[0] }, { ...half, note: halves[1], ...(secondFigure ? { figure: secondFigure } : { otherSide: true as const }) }];
}

export function warmUpTimeline(minutes: number, day: Day, member: Member, gym: boolean): Segment[] {
  const easy = easySeconds(minutes);
  const steps = (['march', 'stepTouch'] as const).map((id): Segment => ({
    part: 'warmUp', kind: 'step', id, name: lowSteps[id].name, how: lowSteps[id].how, seconds: easy / 2,
    ...(gym && { note: t('Në palestër mund të ecësh në shirit ose të ngasësh biçikletën.') }),
  }));
  const count = Math.round((minutes * 60 - easy) / MOVE_SECONDS);
  const moves = choose(warmUpMoves, [...warmUpLists[day], ...warmUpLists.whole, ...warmUpSpares], count, member);
  return [...steps, ...moves.flatMap((id) => pieces('warmUp', 'exercise', id, warmUpMoves[id], MOVE_SECONDS, member.senior))];
}

export function coolDownTimeline(minutes: number, day: Day, member: Member): Segment[] {
  const each = stretchSeconds[member.senior ? 'senior' : 'normal'];
  const count = member.senior ? minutes - 1 : stretchCount[minutes];
  const ids = choose(stretchMoves, [...stretchLists[day], ...stretchLists.whole], count, member);
  return [
    { part: 'coolDown', kind: 'step', id: 'march', name: t('Ec ngadalë në vend'), how: t('Merr frymë thellë dhe qetë, derisa të qetësohet zemra.'), seconds: minutes * 60 - count * each },
    ...ids.flatMap((id) => pieces('coolDown', 'stretch', id, stretchMoves[id], each, member.senior)),
  ];
}
