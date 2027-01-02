import { describe, expect, it } from 'vitest';
import { SWIM_PLAN } from '../data/activities';
import { isExtra } from '../data/plans';
import { musclesOf } from '../data/logging';
import { LAST_SWIM, amountOf, lastSwim, longestSwim, nextSwim, piecesOf, swimMeters, swimMinutes, swimPlace, swimPlanName, swimStep, swimWeeks } from './swimPlan';
import type { SavedWorkout } from './training';

const steps = Array.from({ length: LAST_SWIM }, (_, i) => i + 1);
const swam = (performed_on: string, step?: number): SavedWorkout => ({ id: performed_on, name: swimPlanName(), performed_on, minutes: 30, exercises: [{ id: SWIM_PLAN, name: '', kind: 'clock', perSide: false, ...(step && { step }), sets: [{ seconds: 1800 }] }] });

describe('the swimming program', () => {
  it('goes from 10 to 18 minutes without a stop, at most 2 minutes more at a time', () => {
    const minutes = swimWeeks.map((_, i) => longestSwim(i + 1));
    expect(minutes).toEqual([10, 10, 12, 14, 16, 18]);
    minutes.slice(1).forEach((m, i) => expect(m - minutes[i]).toBeLessThanOrEqual(2));
  });
  it('fits a pool of 25 m, and every swim opens and closes easily', () => {
    for (const step of steps) {
      const pieces = piecesOf(step);
      for (const p of pieces) if ('meters' in p) expect(p.meters % 25).toBe(0);
      expect([pieces[0].kind, pieces.at(-1)!.kind]).toEqual(['warm', 'cool']);
      const { week, swim } = swimPlace(step);
      expect(swimStep(week, swim)).toBe(step);
    }
  });
  it('says how far and about how long', () => {
    expect(steps.map(swimMeters)).toEqual([600, 600, 400, 700, 700, 400, 750, 750, 400, 850, 900, 400, 900, 900, 400, 750, 900, 400]);
    expect([Math.min(...steps.map(swimMinutes)), Math.max(...steps.map(swimMinutes))]).toEqual([25, 35]);
    expect(piecesOf(3).map(amountOf)).toEqual(['100\u00a0m', '4 × 50\u00a0m', '10\u00a0min', '100\u00a0m']);
  });
  it('goes on after the last swim, also after a repeated week', () => {
    expect(nextSwim(lastSwim([]))).toBe(1);
    expect(lastSwim([swam('2026-12-20'), swam('2026-12-18', 4), swam('2026-12-10', 9)])).toBe(4);
    expect(nextSwim(LAST_SWIM)).toBe(LAST_SWIM);
  });
  it('comes on top of the week and colors its muscles', () => {
    expect(isExtra(swimPlanName())).toBe(true);
    expect(musclesOf(SWIM_PLAN)?.main).toContain('deltoids');
  });
});
