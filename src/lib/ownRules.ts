import type { Range } from '../data/fitnessProgram';
import { lighter } from '../data/fitnessProgram';
import { t } from '../i18n';
import { addDays } from './date';
import { lastResults, pausedSince, someMiss, weightOf, type Training } from './progress';
import { bestMax } from './records';
import { comparable } from './travel';
import { formatNumber } from './text';
import { weightText } from './units';
import { existingKg, raisedKg } from './weights';

/**
 * How an exercise of an own program gets harder. Without a rule, the site suggests a weight by its own rules.
 * linear: this much more after a workout with the highest repetitions in every set. percent: a part of the maximum.
 * more: repetitions or seconds instead of weight. none: the member decides alone.
 */
export type Rule =
  | { kind: 'linear'; /** Kilograms. */ step: number; /** The first weight. */ start?: number }
  | { kind: 'percent'; percent: number }
  | { kind: 'more'; step: number; most: number }
  | { kind: 'none' };

export const ruleNames: Record<Rule['kind'] | 'auto', string> = {
  auto: t('Sipas Trupi365'), linear: t('Shto peshë çdo herë'), percent: t('Përqindje e maksimumit'), more: t('Shto pak çdo herë'), none: t('Vendos vetë'),
};

/** What an exercise can follow. Without a weight, only the repetitions or seconds can grow. */
export const rulesFor = (weight: boolean): (Rule['kind'] | 'auto')[] => (weight ? ['auto', 'linear', 'percent', 'none'] : ['none', 'more']);
export const ruleKind = (rule: Rule | undefined, weight: boolean): Rule['kind'] | 'auto' => rule?.kind ?? (weight ? 'auto' : 'none');

/** In a few words: "+2.5 kg" or "75%". */
export function ruleText(rule: Rule | undefined, weight: boolean): string {
  if (rule?.kind === 'linear') return `+${weightText(rule.step)}`;
  if (rule?.kind === 'percent') return `${formatNumber(rule.percent)}%`;
  if (rule?.kind === 'more') return `+${rule.step}`;
  return ruleNames[ruleKind(rule, weight)];
}

/** After this many workouts in a row without all repetitions, the weight goes down. */
export const FAILS = 3;
/** A maximum from the workouts counts only when it is not older than this. */
export const MAX_WEEKS = 12;
/** Careful members never train above this part of their maximum. */
export const CAREFUL_PERCENT = 75;
export const percentLimits = [40, 100, 2.5] as const;
/** Repetitions left over when the weight for other repetitions is worked out. */
const RESERVE = 2;

/** The weight for today, or why there is none. */
export interface Advice {
  /** Kilograms. */
  kg: number | null;
  why: string;
  /** "75%", next to the weight. */
  part?: string;
}

/** The typed maximum, or an estimate from the workouts of the last weeks. */
export function maxOf(id: string, maxes: Record<string, number>, training: Training): { kg: number; typed: boolean } | null {
  const typed = maxes[id];
  if (typed) return { kg: typed, typed: true };
  const kg = estimatedMax(id, training);
  return kg ? { kg, typed: false } : null;
}
export function estimatedMax(id: string, { today, workouts }: Training): number | null {
  const from = addDays(today, -7 * MAX_WEEKS);
  return bestMax(workouts.filter((w) => w.performed_on >= from && w.performed_on <= today).flatMap((w) => w.exercises).filter((e) => e.id === id && e.kind === 'weight').flatMap((e) => e.sets));
}

interface Planned {
  id: string;
  sets: number;
  range: Range;
}

interface Member {
  training: Training;
  maxes: Record<string, number>;
  careful: boolean;
}

const breakText = t('Ke bërë pushim mbi dy javë, prandaj nis më lehtë.');

/** Today's weight for an exercise with a rule. */
export function adviceFor(rule: Rule, { id, sets, range: [low, high] }: Planned, workout: string, { training, maxes, careful }: Member): Advice {
  if (rule.kind === 'none' || rule.kind === 'more') return { kg: null, why: '' };
  const results = lastResults({ ...training, workouts: comparable(training.workouts, workout) }, id, Infinity).flatMap((r) => { const kg = weightOf(r.sets); return kg === null ? [] : [{ ...r, kg }]; });
  const [last] = results;
  const paused = last !== undefined && pausedSince(training, last.day) !== null;

  if (rule.kind === 'percent') {
    const max = maxOf(id, maxes, training);
    const percent = careful ? Math.min(CAREFUL_PERCENT, rule.percent) : rule.percent;
    const part = `${formatNumber(percent)}%`;
    if (!max) return { kg: null, part, why: t('Shkruaj maksimumin tënd te programi. Deri atëherë, zgjidh vetë peshën.') };
    const kg = existingKg(id, (max.kg * percent * (paused ? lighter.break : 1)) / 100);
    return { kg, part, why: paused ? breakText : max.typed ? t('{part} e maksimumit tënd, {max}.', { part, max: weightText(max.kg) }) : t('{part} e maksimumit të llogaritur, {max}.', { part, max: weightText(max.kg) }) };
  }

  if (!last) return { kg: rule.start ?? null, why: rule.start ? t('Pesha e parë e programit tënd.') : '' };
  const { kg } = last;
  if (paused) return { kg: existingKg(id, kg * lighter.break), why: breakText };
  const done = (r: typeof last) => r.sets.length >= sets && !someMiss(r.sets, high);
  const inRow = (is: (r: typeof last) => boolean) => { const end = results.findIndex((r) => r.kg !== kg || !is(r)); return end < 0 ? results.length : end; };
  if (done(last)) {
    if (inRow(done) >= (careful ? 2 : 1)) return { kg: raisedKg(id, kg, rule.step), why: t('Herën e kaluar i bëre të gjitha përsëritjet.') };
    return { kg, why: t('Edhe një herë me këtë peshë, pastaj shto.') };
  }
  if (inRow((r) => someMiss(r.sets, low)) >= FAILS) return { kg: existingKg(id, kg * lighter.down), why: t('{count} herë radhazi munguan përsëritje. Ul pak peshën dhe ngjitu prapë.', { count: FAILS }) };
  if (last.sets.length >= sets && !someMiss(last.sets, low)) return { kg, why: t('Shto peshë kur t’i bësh {reps} përsëritje në çdo seri.', { reps: high }) };
  return { kg, why: t('Herën e kaluar munguan përsëritje. Provoje prapë këtë peshë.') };
}

/**
 * A phase with other repetitions needs another weight. Null while the last sets are near the new repetitions, or when there are none:
 * then the usual rules of the site go on.
 */
export function adviceForReps(id: string, [low, high]: Range, workout: string, { training }: Pick<Member, 'training'>): Advice | null {
  const [last] = lastResults({ ...training, workouts: comparable(training.workouts, workout) }, id, 1);
  if (!last || weightOf(last.sets) === null || pausedSince(training, last.day)) return null;
  const reps = last.sets.map((s) => s.reps ?? 0);
  if (Math.min(...reps) <= high + RESERVE && Math.max(...reps) >= low - RESERVE) return null;
  const max = bestMax(last.sets);
  const kg = max && existingKg(id, max / (1 + (high + RESERVE) / 30));
  return kg ? { kg, why: t('Kjo fazë ka përsëritje të tjera, prandaj ndryshon edhe pesha.') } : null;
}

/** The repetitions or seconds for today: a little more than the weakest set of the last time. */
export function amountFor({ step, most }: Extract<Rule, { kind: 'more' }>, { id, sets, start }: { id: string; sets: number; start: number }, workout: string, field: 'reps' | 'seconds', { training, careful }: Member): number {
  const results = lastResults({ ...training, workouts: comparable(training.workouts, workout) }, id, 2);
  const [last, before] = results;
  if (!last || pausedSince(training, last.day)) return start;
  const weakest = (r: typeof last) => Math.min(...r.sets.map((s) => s[field] ?? 0));
  const reached = weakest(last);
  const enough = last.sets.length >= sets && (!careful || (before !== undefined && weakest(before) >= reached));
  return Math.min(Math.max(most, start), Math.max(start, enough ? reached + step : reached));
}
