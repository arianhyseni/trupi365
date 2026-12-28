import { describe, expect, it } from 'vitest';
import { isFirstGymDay } from './firstDay';
import type { SavedWorkout } from './training';

describe('the first day at the gym', () => {
  const beginner = { place: 'gym', level: 'beginner' } as const;
  it('is offered to beginners at the gym until their first workout', () => {
    expect(isFirstGymDay(beginner, [])).toBe(true);
    expect(isFirstGymDay(beginner, [{} as SavedWorkout])).toBe(false);
  });
  it('is not offered to members who train at home or have trained before', () => {
    expect(isFirstGymDay({ ...beginner, place: 'home' }, [])).toBe(false);
    expect(isFirstGymDay({ ...beginner, level: 'middle' }, [])).toBe(false);
  });
});
