import { describe, expect, it } from 'vitest';
import { tapeScale, valueAt, withGoal } from './tape';
import { draftExercise, type ExercisePlan } from './training';

const plan = (change: Partial<ExercisePlan>) => draftExercise({ id: 'legPress', name: '', kind: 'weight', optionalWeight: false, perSide: false, target: '8–12', range: [8, 12], preset: {}, rest: 60, sets: 3, ...change });

describe('the measuring tape', () => {
  it('goes in the steps of the equipment and stops at its ends', () => {
    const machine = tapeScale(plan({}), 'kg');
    expect(valueAt(machine, 24)).toBe(60);
    expect(valueAt(machine, -3)).toBe(2.5);
    expect(valueAt(machine, 9999)).toBe(500);
    expect(valueAt(tapeScale(plan({ id: 'gobletSquat' }), 'kg'), 25)).toBe(12.5);
  });

  it('reaches zero only when the weight can be left out', () => {
    expect(valueAt(tapeScale(plan({ optionalWeight: true }), 'kg'), 0)).toBe(0);
  });

  it('colors the planned amount', () => {
    expect(tapeScale(plan({}), 'reps').goal).toEqual([8, 12]);
    expect(tapeScale(plan({ range: undefined, target: '10' }), 'reps').goal).toEqual([10, 10]);
    expect(tapeScale(plan({ kind: 'time', range: undefined, target: '20–40\u00a0s' }), 'seconds').goal).toEqual([20, 40]);
    expect(tapeScale(plan({ range: undefined, target: '' }), 'reps').goal).toBeUndefined();
  });

  it('starts at the lowest planned number, but never makes up a weight or a time', () => {
    expect(withGoal(plan({}), 'reps', '')).toBe('8');
    expect(withGoal(plan({}), 'reps', '11')).toBe('11');
    expect(withGoal(plan({}), 'kg', '')).toBe('');
    expect(withGoal(plan({ kind: 'distance', range: undefined, target: '200\u00a0m' }), 'seconds', '')).toBe('');
    expect(withGoal(plan({ kind: 'distance', range: undefined, target: '200\u00a0m' }), 'meters', '')).toBe('200');
  });
});
