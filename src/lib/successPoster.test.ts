import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { lineOf, posterOfRecord, posterOfWin } from './successPoster';

const today = '2027-01-01';
const count = (n: number, from = '2026-08-01') => posterOfWin({ kind: 'count', id: `count ${n}`, count: n, from }, today);
const exists = (scene: string) => existsSync(`src/assets/success/${scene}.webp`);

it('has a scene for every success', () => {
  for (const n of [1, 10, 25, 50, 100, 200, 300, 400, 500]) expect(count(n).scene).toBe(`n${n}`);
  expect(count(900).scene).toBe('cup');
  const others = [...[4, 8, 12, 26, 52].map((weeks) => posterOfWin({ kind: 'weeks', id: '', weeks }, today)), ...(['half', 'goal'] as const).map((kind) => posterOfWin({ kind, id: '', from: today }, today))];
  for (const { scene } of others) expect(exists(scene), scene).toBe(true);
  expect(exists('bar')).toBe(true);
});
it('says how long it took, in weeks and then in months', () => {
  expect(lineOf(count(50)).join('')).toBe('50 stërvitje në 5 muaj');
  expect(lineOf(count(25, '2026-11-20')).join('')).toBe('25 stërvitje në 6 javë');
  expect(lineOf(count(10, '2026-12-28')).join('')).toBe('10 stërvitje');
});
it('shows the record with its exercise', () => {
  const poster = posterOfRecord({ id: 'bench', name: 'Shtytje në stol (bench press)', kind: 'kg', set: { kg: 100, reps: 3 }, before: 95 });
  expect(poster).toMatchObject({ scene: 'bar', strong: 'Rekord i ri', rest: ', Shtytje në stol' });
  expect(lineOf(count(900, '2024-01-01')).join('')).toBe('900 stërvitje në 36 muaj');
  expect(poster.title).toMatch(/^100\skg$/);
});
