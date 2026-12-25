import type { Profile, Sport } from '../account/options';
import { trainingDays, type DaysPerWeek } from '../data/plans';
import { t } from '../i18n';

type Answers = Pick<Profile, 'sport' | 'days_per_week' | 'training_days'>;

export const isDaysPerWeek = (count: number): count is DaysPerWeek => count in trainingDays;

/** Days from one training day to the next one, also over Sunday. */
const gaps = (days: number[]) => days.map((day, i) => (i < days.length - 1 ? days[i + 1] - day : days[0] + 7 - day));
const inARow = (days: number[]) => gaps(days).includes(1);

/** Two HIIT classes need 48 hours between them. With three days or more, a strength day can always go in between. */
const tooCloseForHiit = (sport: Sport | null, days: number[]) => sport === 'hiit' && days.length === 2 && inARow(days);

/** The weekdays with a workout, from Monday (0). Days that a new sport does not allow give way to the suggested ones. */
export function trainingDaysOf({ sport, days_per_week, training_days }: Answers): number[] {
  return training_days && !tooCloseForHiit(sport, training_days) ? training_days : trainingDays[days_per_week];
}

/** What stops these days from being saved. */
export function daysProblem(sport: Sport | null, days: number[]): string | null {
  if (!isDaysPerWeek(days.length)) return t('Zgjidh 2, 3 ose 4 ditë.');
  if (tooCloseForHiit(sport, days)) return t('Mes dy orëve HIIT duhen së paku 48 orë. Zgjidh dy ditë që nuk janë njëra pas tjetrës.');
  return null;
}

/** Up to three days a week, every Fitnes workout trains the whole body. */
export function daysAdvice(sport: Sport | null, days: number[]): string | null {
  if (sport !== 'fitness' || days.length < 2 || days.length > 3 || !inARow(days)) return null;
  return t('Çdo stërvitje e jotja punon gjithë trupin. Më mirë lër së paku një ditë pushim mes tyre.');
}

/** Which two of the training days are for HIIT: never in a row, if possible with the strength days apart too, and as far from each other as they can be. */
export function hiitDays(days: number[]): [number, number] {
  let best: [number, number] = [0, days.length - 1];
  let bestScore = -1;
  for (let a = 0; a < days.length; a++) for (let b = a + 1; b < days.length; b++) {
    const apart = Math.min(...gaps([days[a], days[b]]));
    const strength = days.filter((_, i) => i !== a && i !== b);
    const score = apart < 2 ? 0 : apart + (strength.length > 1 && inARow(strength) ? 0 : 10);
    if (score > bestScore) { best = [a, b]; bestScore = score; }
  }
  return best;
}
