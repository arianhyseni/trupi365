import type { DraftSet } from './training';
import { formatNumber } from './text';
import { roundedDown, toolOf } from './weights';
import { bars } from './plates';
import { readUnit } from './units';

/** Draft rule, the trainer still has to approve it: the part of the working weight, and the repetitions. */
export const warmUpSteps = [{ percent: 40, reps: 8 }, { percent: 60, reps: 5 }, { percent: 80, reps: 3 }];
const EMPTY_BAR_REPS = 10;
/** The next warm-up is at least this much heavier than the one before it. */
const APART = 1.2;

export interface WarmUpSet {
  /** In the unit of the member. */
  weight: number;
  reps: number;
}

/** Warm-up sets before a working weight, from light to heavy. A light weight needs fewer of them. */
export function warmUpFor(exerciseId: string, working: number): WarmUpSet[] {
  const steps = warmUpSteps.flatMap(({ percent, reps }) => {
    const weight = roundedDown(exerciseId, (working * percent) / 100);
    return weight === undefined ? [] : [{ weight, reps }];
  });
  const all = toolOf(exerciseId) === 'barbell' ? [{ weight: bars[readUnit()][0], reps: EMPTY_BAR_REPS }, ...steps] : steps;
  return all.reduce<WarmUpSet[]>((kept, set) => {
    const heavier = set.weight >= (kept.at(-1)?.weight ?? 0) * APART;
    return heavier && set.weight < working ? [...kept, set] : kept;
  }, []);
}

/** The same as sets to tick. */
export const asDraftSets = (sets: WarmUpSet[]): DraftSet[] => sets.map(({ weight, reps }) => ({ type: 'warmup', kg: formatNumber(weight), reps: String(reps), done: false }));
