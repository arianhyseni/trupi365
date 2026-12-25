import { describe, expect, it } from 'vitest';
import { programExercises } from '../data/fitnessProgram';
import { stepWeight, toolOf, weightChoices } from './weights';

describe('weights to choose from', () => {
  it('fit the equipment of the exercise', () => {
    expect(weightChoices('gobletSquat', null)[0]).toBe(1);
    expect(weightChoices('bench', null)[0]).toBe(20);
    expect(weightChoices('legPress', null).slice(0, 2)).toEqual([5, 10]);
    expect(toolOf('an exercise that no longer exists')).toBe('dumbbell');
  });

  it('always hold the current weight, in order and without repeats', () => {
    for (const id of Object.keys(programExercises)) {
      for (const kg of [0.5, 1, 7.25, 12.5, 61, 300, 999]) {
        const choices = weightChoices(id, kg);
        expect(choices).toHaveLength(20);
        expect(choices).toContain(kg);
        expect(choices).toEqual([...new Set(choices)].sort((a, b) => a - b));
      }
    }
  });

  it('step up and down, but never to zero', () => {
    expect(stepWeight('bench', 60, 1)).toBe(62.5);
    expect(stepWeight('gobletSquat', null, 1)).toBe(1);
    expect(stepWeight('gobletSquat', 0.5, -1)).toBeNull();
    expect(stepWeight('gobletSquat', null, -1)).toBeNull();
    expect(stepWeight('legPress', 999, 1)).toBe(999);
  });
});
