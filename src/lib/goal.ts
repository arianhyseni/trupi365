import type { Profile, SavedHealth } from '../account/options';
import { addDays, partsOf } from './date';
import { LOW_BMI, isLight } from './nutrition';
import { trainedDays, weekStart } from './streak';
import type { LoggedSet, SavedWorkout } from './training';

export interface WeightNote {
  /** yyyy-mm-dd */
  noted_on: string;
  kg: number;
}

/** The page looks back this far. */
const WEEKS_BACK = 26;
const WEEKS_SHOWN = 8;

const dayNumber = (iso: string) => {
  const { year, month, day } = partsOf(iso);
  return Date.UTC(year, month, day) / 86_400_000;
};
export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);

type Body = Pick<Profile, 'height_cm' | 'weight_kg'>;
type Health = Pick<SavedHealth, 'pregnancy' | 'recent_birth'>;

/** Whether a member may aim for a weight. Never during pregnancy, in the year after a birth, or when they are light already. */
export function targetRule(body: Body, health: Health | null): 'yes' | 'no' | 'height' {
  if (health?.pregnancy || health?.recent_birth || isLight(body)) return 'no';
  return body.height_cm === null ? 'height' : 'yes';
}

/** The lowest weight a member of this height can aim for, rounded up to half a kilogram. */
export const lowestTarget = (height_cm: number) => Math.ceil(LOW_BMI * (height_cm / 100) ** 2 * 2) / 2;

/** The weight the member aims for, or null when it does not count now. */
export function targetOf(profile: Pick<Profile, 'goal' | 'target_weight_kg'> & Body, health: Health | null): number | null {
  return profile.goal === 'weight' && targetRule(profile, health) === 'yes' ? profile.target_weight_kg : null;
}

/** The notes of the last half year. The newest one always stays. */
export const recentWeights = (notes: WeightNote[], today: string) =>
  notes.filter((n, i) => i === notes.length - 1 || n.noted_on >= addDays(today, -7 * WEEKS_BACK));

export type Measure = 'kg' | 'reps' | 'seconds';

export interface Lift {
  id: string;
  name: string;
  measure: Measure;
  /** The best of each week with this exercise, oldest first. */
  points: number[];
  /** Monday of the first of these weeks. */
  from: string;
}

const best = (sets: LoggedSet[], measure: Measure) => Math.max(...sets.map((s) => s[measure] ?? 0));

/**
 * How each exercise went up or down, by the best set of a week. Heavy and light days of one week count together.
 * The exercises done in most weeks come first.
 */
export function liftsOf(workouts: SavedWorkout[], today: string): Lift[] {
  const since = weekStart(addDays(today, -7 * (WEEKS_BACK - 1)));
  const found = new Map<string, { name: string; weeks: Map<string, LoggedSet[]> }>();
  // Oldest first, so the weeks are in order.
  const inTime = workouts.filter((w) => w.performed_on >= since && w.performed_on <= today).sort((a, b) => a.performed_on.localeCompare(b.performed_on));
  for (const { performed_on, exercises } of inTime) {
    for (const { id, name, kind, sets } of exercises) {
      if (kind === 'clock' || kind === 'distance') continue;
      const { weeks } = found.get(id) ?? found.set(id, { name, weeks: new Map() }).get(id)!;
      const week = weekStart(performed_on);
      weeks.set(week, [...(weeks.get(week) ?? []), ...sets]);
    }
  }
  return [...found].flatMap(([id, { name, weeks }]): Lift[] => {
    const lift = measured([...weeks]);
    return lift ? [{ id, name, ...lift }] : [];
  }).sort((a, b) => b.points.length - a.points.length);
}

/** Kilograms when they changed. With the same weight, or none, the repetitions show the progress. */
function measured(weeks: [week: string, sets: LoggedSet[]][]): Pick<Lift, 'measure' | 'points' | 'from'> | null {
  const by = (measure: Measure, of: typeof weeks) => {
    const known = of.filter(([, sets]) => best(sets, measure) > 0);
    return known.length > 1 ? { measure, from: known[0][0], points: known.map(([, sets]) => best(sets, measure)) } : null;
  };
  const kg = by('kg', weeks);
  if (kg && new Set(kg.points).size > 1) return kg;
  const same = kg?.points[0];
  // Repetitions without the weight do not compare with those that had it.
  return by('reps', weeks.map(([week, sets]) => [week, sets.filter((s) => s.kg === same)])) ?? kg ?? by('seconds', weeks);
}

export interface TrainedWeek {
  monday: string;
  done: number;
}

/** Training days done in each of the last weeks, from the first workout on. More than planned counts as planned. */
export function trainedWeeks(dates: string[], planned: number, today: string): TrainedWeek[] {
  const first = dates.filter((d) => d <= today).sort()[0];
  if (!first) return [];
  return Array.from({ length: WEEKS_SHOWN }, (_, i) => addDays(weekStart(today), 7 * (i - WEEKS_SHOWN + 1)))
    .filter((monday) => monday >= weekStart(first))
    .map((monday) => ({ monday, done: Math.min(planned, trainedDays(dates, monday)) }));
}
