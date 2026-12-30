import { expect, test } from 'vitest';
import { fitOf } from './useFit';

test('names that fit keep their size, and longer ones become just small enough', () => {
  expect(fitOf(312, 308)).toBe(1);
  expect(fitOf(272, 308)).toBeLessThanOrEqual(272 / 308);
  expect(fitOf(272, 308)).toBeGreaterThan(0.88 - 0.001);
  expect(fitOf(0, 308)).toBe(1); // On a computer the bar is hidden, so it has no width.
});
