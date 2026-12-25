import { describe, expect, it } from 'vitest';
import { isMastered, isTired, isTooHard, weightChange } from './progress';
import type { Feeling, SavedWorkout } from './training';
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

const felt = (feeling: Feeling, workout: SavedWorkout): SavedWorkout => ({ ...workout, feeling });
const today = '2026-12-25';

describe('the answer after a workout', () => {
  const top = bench('2026-12-23', 40, 12, 12, 12);
  const low = bench('2026-12-23', 40, 8, 7, 6);
  it('raises the weight after one easy workout, but only with the highest number in every set', () => {
    expect(change(today, felt('easy', top))).toEqual({ kg: 40, change: 'up', felt: true });
    expect(change(today, felt('right', top))).toBeNull();
    expect(change(today, felt('easy', bench('2026-12-23', 40, 12, 11)))).toBeNull();
  });
  it('does not hurry careful members', () => {
    expect(weightChange({ today, workouts: [felt('easy', top)] }, 'bench', [8, 12], true)).toBeNull();
    expect(weightChange({ today, workouts: [felt('easy', top), bench('2026-12-21', 40, 12, 12)] }, 'bench', [8, 12], true)).toEqual({ kg: 40, change: 'up' });
  });
  it('lowers the weight after one hard workout below the lowest number', () => {
    expect(change(today, felt('hard', low))).toEqual({ kg: 40, change: 'down', felt: true });
    expect(change(today, felt('hard', bench('2026-12-23', 40, 9, 9)))).toBeNull();
    expect(change(today, low)).toBeNull();
  });
  it('waits with more weight after a hard workout', () => {
    expect(change(today, felt('hard', top), bench('2026-12-21', 40, 12, 12))).toBeNull();
  });
  it('works the same for exercises without weight', () => {
    const own = (feeling: Feeling | undefined, reps: number): SavedWorkout => ({ ...bench('2026-12-23', 0), feeling, exercises: [{ id: 'pushUp', name: '', kind: 'reps', perSide: false, sets: [{ reps }, { reps }] }] });
    const training = (...workouts: SavedWorkout[]) => ({ today, workouts });
    expect(isMastered(training(own('easy', 15)), 'pushUp', [10, 15])).toBe(true);
    expect(isMastered(training(own('easy', 15)), 'pushUp', [10, 15], true)).toBe(false);
    expect(isMastered(training(own('hard', 15), own(undefined, 15)), 'pushUp', [10, 15])).toBe(false);
    expect(isMastered(training(own(undefined, 15), own(undefined, 15)), 'pushUp', [10, 15])).toBe(true);
    expect(isTooHard(training(own('hard', 6)), 'pushUp', [10, 15])).toBe(true);
    expect(isTooHard(training(own('right', 6)), 'pushUp', [10, 15])).toBe(false);
  });
});

describe('isTired', () => {
  const hard = (day: string, more: Partial<SavedWorkout> = {}) => ({ ...felt('hard', bench(day, 40, 8, 8)), ...more });
  const tired = (...workouts: SavedWorkout[]) => isTired({ today, workouts });
  const hiit = hard('2026-12-22', { exercises: [{ id: 'hiit', name: '', kind: 'clock', perSide: false, sets: [{ seconds: 900 }] }] });
  it('needs two hard workouts in a row', () => {
    expect(tired(hard('2026-12-23'), hard('2026-12-21'))).toBe(true);
    expect(tired(hard('2026-12-23'))).toBe(false);
    expect(tired(hard('2026-12-23'), felt('right', bench('2026-12-22', 40, 8)), hard('2026-12-21'))).toBe(false);
    expect(tired(bench('2026-12-24', 40, 8), hard('2026-12-23'), hard('2026-12-21'))).toBe(false);
  });
  it('skips classes and ends with a break', () => {
    expect(tired(hiit, hard('2026-12-21'))).toBe(false);
    expect(tired(hard('2026-12-23'), hiit, hard('2026-12-21'))).toBe(true);
    expect(tired(hard('2026-12-10'), hard('2026-12-08'))).toBe(false);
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
