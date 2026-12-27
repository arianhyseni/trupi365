import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { keepOpenClass, planOf, readOpenClass, type OpenClass } from './openClass';

const open: OpenClass = { path: '/ora-hiit', id: '1', date: '2026-12-24', plan: 'a40', elapsed: 90, done: { warmUp: 90 }, moved: [['bridge', 20]], ended: false, at: 1000 };
const HOUR = 3600 * 1000;

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) });
});
afterEach(() => vi.unstubAllGlobals());

it('gives a class back to the same member only', () => {
  keepOpenClass('a', open);
  expect(readOpenClass('a', 2000)).toEqual(open);
  expect(readOpenClass('b', 2000)).toBeNull();
  keepOpenClass('a', null);
  expect(readOpenClass('a', 2000)).toBeNull();
});
it('forgets a class after six hours', () => {
  keepOpenClass('a', open);
  expect(readOpenClass('a', 5 * HOUR)).toEqual(open);
  expect(readOpenClass('a', 7 * HOUR)).toBeNull();
});
it('works without storage', () => {
  vi.stubGlobal('localStorage', undefined);
  keepOpenClass('a', open);
  expect(readOpenClass('a')).toBeNull();
});
it('tells two classes apart', () => {
  expect(planOf([{ id: 'a', seconds: 40 }, { seconds: 20 }])).not.toBe(planOf([{ id: 'b', seconds: 40 }, { seconds: 20 }]));
});
