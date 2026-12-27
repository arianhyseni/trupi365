import { expect, test } from 'vitest';
import { avatarAgeOf, avatarAges, avatarPicture, avatarsFor } from './avatars';

test('every avatar has its own picture', () => {
  const all = (['f', 'm'] as const).flatMap((sex) => avatarAges.flatMap((age) => avatarsFor(sex, age.value)));
  expect(all).toHaveLength(40);
  expect(new Set(all.map(avatarPicture)).size).toBe(40);
  expect(all.every(avatarPicture)).toBe(true);
  expect(avatarPicture(null)).toBeUndefined();
});

test('the pictures open at the saved one, or at the age of the member', () => {
  expect(avatarAgeOf('m-45-2', 2005, 2026)).toBe(45);
  expect([2008, 2002, 2001, 1991, 1982, 1981, 1950].map((year) => avatarAgeOf(null, year, 2026))).toEqual([18, 18, 25, 35, 35, 45, 45]);
  expect(avatarAgeOf(null, null)).toBe(25);
});
