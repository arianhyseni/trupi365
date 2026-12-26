import { expect, test } from 'vitest';
import { ageTexts, clampAge, lookForAge, MAX_AGE, MIN_AGE, textForAge, toAge } from './ageLooks';

test('every age has one text, and the color changes at 40', () => {
  expect([18, 24, 25, 34, 35, 44, 45, 75].map((age) => ageTexts.indexOf(textForAge(age)))).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  expect([18, 39, 40, 75].map(lookForAge)).toEqual(['blue', 'blue', 'red', 'red']);
});

test('ages stay on the scale', () => {
  expect([3, 18, 30.6, 99].map(clampAge)).toEqual([18, 18, 31, 75]);
});

test('every age has a picture of its number', () => {
  const pictures = Object.keys(import.meta.glob('../assets/numbers/*.webp', { query: '?url' }));
  const ages = Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => MIN_AGE + i);
  expect(pictures.sort()).toEqual(ages.map((age) => `../assets/numbers/${age}.webp`));
});

test('an age from the address or the account is only used when it is on the scale', () => {
  expect(['24', 24, '18', '75'].map(toAge)).toEqual([24, 24, 18, 75]);
  expect([null, undefined, '', 'abc', '17', '76', '24.5', {}].map(toAge)).toEqual(Array(8).fill(null));
});
