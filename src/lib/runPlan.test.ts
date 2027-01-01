import { describe, expect, it } from 'vitest';
import { RUN_PLAN } from '../data/activities';
import { isExtra } from '../data/plans';
import { addDays } from './date';
import { GOAL_STEP, LAST_RUN, askedRun, goalSeconds, isRunDone, longestRun, placeOf, runMinutes, runPlan, runPlanName, runText, runTimeline, runWeeks, stepOf } from './runPlan';
import type { SavedWorkout } from './training';

const today = '2026-12-24';
const ran = (performed_on: string, step?: number, id = RUN_PLAN): SavedWorkout => ({ id: performed_on, name: runPlanName(), performed_on, minutes: 30, exercises: [{ id, name: '', kind: 'clock', perSide: false, ...(step && { step }), sets: [{ seconds: 1800 }] }] });
const plan = (workouts: SavedWorkout[] = []) => runPlan(workouts);

describe('from run to run', () => {
  it('starts at the first one', () => expect(plan()).toEqual({ last: 0, next: 1 }));
  it('goes on after the last finished run, also after a repeated week', () => {
    expect(plan([ran('2026-12-20'), ran('2026-12-18', 4)])).toMatchObject({ last: 4, next: 5 });
    expect(plan([ran('2026-12-20', 4), ran('2026-12-10', 9)])).toMatchObject({ last: 4, next: 5 });
    expect(plan([ran(addDays(today, -9), LAST_RUN)])).toMatchObject({ last: LAST_RUN, next: GOAL_STEP });
  });
  it('ends with 5 km, which have no clock', () => {
    const [before, after] = [[ran('2026-12-20', LAST_RUN)], [ran('2026-12-22', GOAL_STEP), ran('2026-12-20', LAST_RUN)]];
    expect(plan(before)).toMatchObject({ next: GOAL_STEP });
    expect(plan(after)).toMatchObject({ last: GOAL_STEP, next: GOAL_STEP });
    expect([goalSeconds(before), goalSeconds(after)]).toEqual([undefined, 1800]);
    expect(askedRun(String(LAST_RUN))).toBe(LAST_RUN);
    expect(askedRun(String(GOAL_STEP))).toBeNull();
  });
  it('opens every run with a clock', () => {
    expect(['1', '5', '27'].map(askedRun)).toEqual([1, 5, 27]);
    for (const wrong of [null, '', '0', '28', '1.5', 'x', '-1']) expect(askedRun(wrong)).toBeNull();
  });
  it('comes on top of the week', () => expect(isExtra(runPlanName())).toBe(true));
});

describe('the runs', () => {
  it('are those of the plan', () => {
    const all = Array.from({ length: LAST_RUN }, (_, i) => runMinutes(i + 1));
    expect(all).toEqual([28.5, 28.5, 28.5, 29, 29, 29, 25, 25, 25, 31.5, 31.5, 31.5, 31, 31, 30, 34, 33, 35, 35, 35, 35, 38, 38, 38, 40, 40, 40]);
    expect(runWeeks.map((_, i) => longestRun(i + 1))).toEqual([1, 1.5, 3, 5, 20, 25, 25, 28, 30]);
    expect(runWeeks).toHaveLength(9);
  });
  it('are led from walk to walk, as long as they say', () => {
    for (let step = 1; step <= LAST_RUN; step++) {
      const pieces = runTimeline(step);
      expect(pieces.reduce((sum, p) => sum + p.seconds, 0)).toBe(runMinutes(step) * 60);
      expect([pieces[0].seconds, pieces.at(-1)!.seconds]).toEqual([300, 300]);
      pieces.slice(1, -1).forEach((p, i) => expect(p.pace).toBe(i % 2 ? undefined : 'fast'));
      const { week, run } = placeOf(step);
      expect(stepOf(week, run)).toBe(step);
    }
  });
  it('count only when nearly all of it was done', () => {
    expect(isRunDone(1, 18.5 * 60)).toBe(true);
    expect(isRunDone(1, 10 * 60)).toBe(false);
  });
  it('read well', () => {
    expect(runText(1)).toBe('Vrapo 8 herë nga 1\u00a0min. Mes tyre ec 1:30\u00a0min.');
    expect(runText(7)).toBe('Vrapo 4 herë: 1:30\u00a0min, 3\u00a0min, 1:30\u00a0min, 3\u00a0min. Mes tyre ec 1:30\u00a0min – 3\u00a0min.');
    expect(runText(27)).toBe('Vrapo 30\u00a0min pa ndalur.');
  });
});
