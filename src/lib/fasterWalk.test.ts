import { describe, expect, it } from 'vitest';
import { FASTER_WALK } from '../data/activities';
import { isExtra } from '../data/plans';
import { soundsBetween } from './beat';
import { fastTimes, fasterWalkName, mayWalkFaster, walkMinutes, walkTimeline } from './fasterWalk';
import type { SavedWorkout } from './training';

const today = '2026-12-24';
const walked = (performed_on: string, id = FASTER_WALK): SavedWorkout => ({ id: performed_on, name: fasterWalkName(), performed_on, minutes: 30, exercises: [{ id, name: '', kind: 'clock', perSide: false, sets: [{ seconds: 1800 }] }] });
const may = (workouts: SavedWorkout[], date = today) => mayWalkFaster({ today, workouts }, date);

describe('the next walk', () => {
  it('takes turns with the steady walk', () => {
    expect(may([])).toBe(true);
    expect(may([walked(today)])).toBe(false);
    expect(may([walked('2026-12-23')])).toBe(false);
    expect(may([walked('2026-12-22')])).toBe(true);
    expect(may([walked(today)], '2026-12-26')).toBe(true);
    expect(may([walked(today, 'activity-walk')])).toBe(true);
  });
});

describe('the walk', () => {
  it('is as long as it says, with three easy minutes between the fast ones', () => {
    for (let minutes = 15; minutes <= 60; minutes += 5) {
      const pieces = walkTimeline(minutes);
      expect(pieces.reduce((sum, p) => sum + p.seconds, 0)).toBe(minutes * 60);
      expect(pieces.filter((p) => p.pace === 'fast')).toHaveLength(fastTimes(minutes));
      expect(pieces[0].seconds).toBeGreaterThanOrEqual(300);
      expect(pieces[0].seconds).toBeLessThanOrEqual(480);
      expect(pieces.at(-1)!.seconds).toBe(300);
      pieces.slice(1, -1).forEach((p, i) => expect([p.pace, p.seconds]).toEqual(i % 2 ? [undefined, 180] : ['fast', 60]));
    }
    expect(fastTimes(30)).toBe(5);
  });
  it('counts down only before a fast minute', () => {
    const pieces = walkTimeline(15);
    let at = 0;
    for (const [i, piece] of pieces.entries()) {
      at += piece.seconds;
      const beeps = soundsBetween(pieces, at - 4, at).filter((s) => s.accent === 'countdown').length;
      expect(beeps).toBe(pieces[i + 1]?.pace === 'fast' ? 3 : 0);
    }
  });
  it('only takes minutes that a rest day offers', () => {
    expect(['15', '30', '60'].map(walkMinutes)).toEqual([15, 30, 60]);
    for (const wrong of [null, '', '0', '10', '31', '65', 'x', '1e9']) expect(walkMinutes(wrong)).toBeNull();
  });
  it('comes on top of the week', () => expect(isExtra(fasterWalkName())).toBe(true));
});
