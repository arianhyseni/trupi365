import { expect, test } from 'vitest';
import { ageLooks, clampAge, lookForAge, toAge } from './ageLooks';
import { figures } from './figures';

test('every age has one look', () => {
  expect([18, 24, 25, 34, 35, 44, 45, 75].map((age) => lookForAge(age).id)).toEqual(['young', 'young', 'busy', 'busy', 'steady', 'steady', 'strong', 'strong']);
});

test('ages stay on the scale', () => {
  expect([3, 18, 30.6, 99].map(clampAge)).toEqual([18, 18, 31, 75]);
});

test('every look has a moving figure', () => {
  for (const look of ageLooks) expect(figures[look.exercise], look.exercise).toBeDefined();
});

test('an age from the address or the account is only used when it is on the scale', () => {
  expect(['24', 24, '18', '75'].map(toAge)).toEqual([24, 24, 18, 75]);
  expect([null, undefined, '', 'abc', '17', '76', '24.5', {}].map(toAge)).toEqual(Array(8).fill(null));
});
