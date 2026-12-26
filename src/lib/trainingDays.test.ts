import { expect, it } from 'vitest';
import { trainingDays } from '../data/plans';
import { daysAdvice, daysProblem, hiitDays, trainingDaysOf, withAllowedDays } from './trainingDays';

/** Every way to choose this many weekdays. */
const choices = (count: number, from = 0): number[][] =>
  count === 0 ? [[]] : Array.from({ length: 7 - from }, (_, i) => from + i).flatMap((day) => choices(count - 1, day + 1).map((rest) => [day, ...rest]));

it('uses the chosen days, and suggests days without them', () => {
  const member = { sport: 'fitness', days_per_week: 3 } as const;
  expect(trainingDaysOf({ ...member, training_days: [1, 3, 5] })).toEqual([1, 3, 5]);
  expect(trainingDaysOf({ ...member, training_days: null })).toEqual([0, 2, 4]);
});

it('keeps two HIIT classes 48 hours apart, also over Sunday and after a change of sport', () => {
  for (const days of [[0, 1], [0, 6]]) {
    expect(daysProblem('hiit', days)).not.toBeNull();
    expect(daysProblem('fitness', days)).toBeNull();
    expect(trainingDaysOf({ sport: 'hiit', days_per_week: 2, training_days: days })).toEqual(trainingDays[2]);
  }
  for (const count of [2, 3, 4]) for (const days of choices(count)) {
    if (daysProblem('hiit', days)) continue;
    const [a, b] = hiitDays(days).map((i) => days[i]);
    expect(Math.min(b - a, a + 7 - b), days.join()).toBeGreaterThanOrEqual(2);
  }
});

it('keeps the HIIT days of the suggested weeks', () => {
  expect([2, 3, 4].map((n) => hiitDays(trainingDays[n as 2 | 3 | 4]))).toEqual([[0, 1], [0, 2], [0, 2]]);
});

it('advises a rest day only between full-body workouts', () => {
  expect(daysAdvice('fitness', [0, 1, 4])).not.toBeNull();
  expect(daysAdvice('fitness', [0, 2, 6])).not.toBeNull();
  for (const [sport, days] of [['fitness', [1, 3, 5]], ['fitness', [0, 1, 2, 3]], ['aerobics', [0, 1, 2]]] as const) expect(daysAdvice(sport, [...days])).toBeNull();
});

it('needs two to four days, and up to six in Fitnes', () => {
  for (const [sport, most] of [['fitness', 6], ['aerobics', 4], [null, 4]] as const) for (let count = 0; count <= 7; count++)
    expect(daysProblem(sport, choices(count)[0]) === null, `${sport} ${count}`).toBe(count >= 2 && count <= most);
});

it('gives 4 days to someone who leaves Fitnes with more', () => {
  const six = { sport: 'fitness', days_per_week: 6, training_days: [0, 1, 2, 3, 4, 6] } as const;
  const member = { ...six, training_days: [...six.training_days] };
  expect(withAllowedDays(member)).toBe(member);
  expect(withAllowedDays({ ...member, sport: 'hiit' })).toMatchObject({ days_per_week: 4, training_days: null });
});

it('follows the split in its advice about rest days', () => {
  expect(daysAdvice('fitness', [0, 1, 2], 'pushPullLegs')).toBeNull();
  expect(daysAdvice('fitness', [0, 1, 2, 3], 'movements')).not.toBeNull();
  // This split has no week of 3 days, so the suggested one counts.
  expect(daysAdvice('fitness', [0, 1, 2], 'oneMuscle')).not.toBeNull();
});
