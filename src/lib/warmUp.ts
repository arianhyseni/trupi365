import { withWarmUps, workingSets, type Draft, type DraftExercise, type DraftSet, type ExercisePlan } from './training';
import { formatNumber } from './text';
import { roundedDown, toolOf } from './weights';
import { goalOf } from './tape';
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

/** Draft rule, the trainer still has to approve it: the light set has this many repetitions more than the plan, up to a limit. */
export const lightSetReps = { more: 4, most: 15 };
/** Above this part of the working weight, the set keeps the fewer repetitions of its warm-up step. */
const LIGHT = 0.5;

/** The light set before a working weight: the first warm-up step, with more repetitions. Null when no weight is lighter. */
export function lightSetFor(exercise: Pick<DraftExercise, 'id' | 'range' | 'target'>, working: number | null): { weight?: number; reps: number } | null {
  const reps = Math.min((goalOf(exercise)?.[1] ?? 10) + lightSetReps.more, lightSetReps.most);
  // The first time, the member chooses the weight.
  if (working === null) return { reps };
  const first = warmUpFor(exercise.id, working).at(0);
  if (!first) return null;
  return first.weight <= working * LIGHT ? { weight: first.weight, reps } : first;
}

type Planned = Pick<ExercisePlan, 'id' | 'kind' | 'optionalWeight' | 'circuit'>;
/** The place of the first exercise that needs a weight, or -1. Rounds go on without a stop, so they have no light set. */
export const lightSetAt = (exercises: Planned[], circuit: boolean) =>
  (circuit ? -1 : exercises.findIndex((e) => e.kind === 'weight' && !e.optionalWeight && !e.circuit));

/** Someone still has to do the light set of this exercise. */
export const lightSetWaits = ({ sets }: Pick<DraftExercise, 'sets'>) => sets.some((s) => isLight(s) && !s.done);
export const isLight = ({ type, light }: DraftSet) => type === 'warmup' && light === true;

/** Puts one light set before the first exercise with a weight. */
export function withLightSet<D extends Pick<Draft, 'exercises' | 'circuit'>>(draft: D): D {
  const at = lightSetAt(draft.exercises, draft.circuit);
  return { ...draft, exercises: draft.exercises.map((e, i) => (i === at ? withWarmUps(e, [{ type: 'warmup', light: true, done: false }]) : e)) };
}
export const withoutLightSet = (exercise: DraftExercise): DraftExercise => ({ ...exercise, sets: exercise.sets.filter((s) => !isLight(s) || s.done) });

/** After an exercise was swapped or taken out, the light set nobody did yet moves to the one that is first now. */
export function moveLightSet<D extends Pick<Draft, 'exercises' | 'circuit'>>(before: D, after: D): D {
  const begun = after.exercises.some((e) => e.kind === 'weight' && workingSets(e).some((s) => s.done));
  return before.exercises.some(lightSetWaits) && !begun ? withLightSet({ ...after, exercises: after.exercises.map(withoutLightSet) }) : after;
}
