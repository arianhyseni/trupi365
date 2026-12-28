import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { SavedWorkout } from '../lib/training';
import { dropUnsent, joined, keepUnsent, readUnsent, withUnsent } from './unsent';

const workout = (id: string, performed_on: string, more: Partial<SavedWorkout> = {}): SavedWorkout => ({ id, name: 'A', performed_on, minutes: 30, exercises: [], ...more });
const diary = { note: 'Mirë', tiredness: 2, recovery: 4 };

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) });
});
afterEach(() => vi.unstubAllGlobals());

it('shows what waits as if it was sent', () => {
  const saved = [workout('b', '2026-12-26'), workout('a', '2026-12-24')];
  const shown = withUnsent(saved, [{ id: 'c', workout: workout('c', '2026-12-25'), diary }, { id: 'a', gone: true }, { id: 'b', diary }]);
  expect(shown.map((w) => [w.id, w.note])).toEqual([['b', 'Mirë'], ['c', 'Mirë']]);
});

it('joins two changes of one workout, and a deleted one stays deleted', () => {
  const first = { id: 'a', workout: workout('a', '2026-12-24', { feeling: 'easy' as SavedWorkout['feeling'] }) };
  const both = joined(first, { id: 'a', diary });
  expect(both).toEqual({ ...first, diary });
  expect(joined(both, { id: 'a', workout: workout('a', '2026-12-25') })).toMatchObject({ diary, workout: { performed_on: '2026-12-25', feeling: 'easy' } });
  expect(joined(both, { id: 'a', gone: true })).toEqual({ id: 'a', gone: true });
});

it('keeps a change that was made while the older one was sent', () => {
  const old = { id: 'a', workout: workout('a', '2026-12-24') };
  keepUnsent('me', old);
  keepUnsent('me', { ...old, diary });
  dropUnsent('me', old);
  expect(readUnsent('me')).toHaveLength(1);
  dropUnsent('me', { ...old, diary });
  expect(readUnsent('me')).toEqual([]);
  expect(readUnsent('you')).toEqual([]);
});
