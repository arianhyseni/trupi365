import { describe, expect, it } from 'vitest';
import { weightChange } from './progress';
import type { SavedWorkout } from './training';
import { changedWeight } from './weights';

const bench = (performed_on: string, kg: number, ...reps: number[]): SavedWorkout => ({
  id: performed_on, name: 'A', performed_on, minutes: 30,
  exercises: [{ id: 'bench', name: '', kind: 'weight', perSide: false, sets: reps.map((r) => ({ kg, reps: r })) }],
});
const change = (today: string, ...workouts: SavedWorkout[]) => weightChange({ today, workouts }, 'bench', [8, 12]);

describe('weightChange', () => {
  it('goes up after two workouts in a row with the highest number in every set', () => {
    expect(change('2026-12-25', bench('2026-12-23', 40, 12, 12, 12), bench('2026-12-21', 40, 12, 13, 12))).toEqual({ kg: 40, change: 'up' });
    expect(change('2026-12-25', bench('2026-12-23', 40, 12, 12, 11), bench('2026-12-21', 40, 12, 12, 12))).toBeNull();
    expect(change('2026-12-25', bench('2026-12-23', 42.5, 12, 12), bench('2026-12-21', 40, 12, 12))).toBeNull();
    expect(change('2026-12-25', bench('2026-12-23', 40, 12, 12))).toBeNull();
  });
  it('goes down after two workouts in a row below the lowest number', () => {
    expect(change('2026-12-25', bench('2026-12-23', 40, 8, 7), bench('2026-12-21', 40, 9, 6))).toEqual({ kg: 40, change: 'down' });
  });
  it('goes down after two weeks without training, but not after another workout in between', () => {
    expect(change('2026-12-25', bench('2026-12-11', 40, 12, 12))).toEqual({ kg: 40, change: 'break' });
    expect(change('2026-12-25', { ...bench('2026-12-18', 40), exercises: [] }, bench('2026-12-11', 40, 10, 10))).toBeNull();
  });
});

describe('changedWeight', () => {
  it('uses the approved steps, rounded to weights that exist', () => {
    expect(changedWeight('bench', 40, 'up', true)).toBe(42.5);
    expect(changedWeight('bench', 40, 'up', false)).toBe(42.5);
    expect(changedWeight('barbellSquat', 60, 'up', true)).toBe(65);
    expect(changedWeight('barbellSquat', 60, 'up', false)).toBe(67.5);
    expect(changedWeight('curl', 10, 'up', true)).toBe(12);
    expect(changedWeight('bench', 40, 'down', false)).toBe(35);
    expect(changedWeight('bench', 50, 'break', false)).toBe(40);
    expect(changedWeight('curl', 1, 'down', true)).toBeNull();
  });
});
