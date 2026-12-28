import { expect, it } from 'vitest';
import { dayOptions } from '../data/plans';
import { splitOf } from '../data/splits';
import { exampleSplits, exampleWeek } from './exampleWeek';

const today = '2026-12-28';

it('shows different splits for every number of days and age, each with a full week', () => {
  for (const { value: days } of dayOptions) for (const age of [18, 30, 50, 64, 65, 80]) {
    const splits = exampleSplits(age, days, today);
    expect(splits.length, `${age} ${days}`).toBeGreaterThan(age < 65 && days > 2 ? 3 : 0);
    for (const split of splits) {
      const week = exampleWeek(age, days, split, today);
      expect(week, `${split.id} ${age} ${days}`).toHaveLength(days);
      const planned = splitOf(split.id).weeks[days]!.map((w) => w.name);
      expect(week.filter((w) => w.exercises.length > 0).every((w) => (planned as string[]).includes(w.name)), split.id).toBe(true);
    }
  }
});

it('starts with what a beginner gets, and names the level a split needs', () => {
  expect(exampleSplits(30, 3, today)).toEqual([
    { id: 'abc', level: 'beginner' }, { id: 'upperLowerFull', level: 'beginner' }, { id: 'pushPullLegs', level: 'middle' }, { id: 'glutes', level: 'beginner' },
  ]);
  for (const { value: days } of dayOptions) expect(exampleSplits(30, days, today)[0].level).toBe('beginner');
  expect(exampleSplits(70, 3, today).every((split) => split.level === 'beginner')).toBe(true);
});
