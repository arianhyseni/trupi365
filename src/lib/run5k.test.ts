import { describe, expect, it } from 'vitest';
import type { Profile, SavedHealth } from '../account/options';
import { RUN_5K } from '../data/activities';
import { isExtra } from '../data/plans';
import { soundsBetween } from './beat';
import { addDays } from './date';
import { goalSeconds, isEnough, mainMinutes, minutesOfRun, runDays, runName, runNumber, runState, runTimeline, runWeeks, weekBefore, type RunDay } from './run5k';
import type { SavedWorkout } from './training';

/** A Thursday. */
const today = '2026-12-24';
const member: Profile = {
  member_number: 7, first_name: 'Arta', avatar: null, sex: 'f', birth_year: 1995, height_cm: 170, weight_kg: 65, sport: 'fitness', goal: 'fitness', target_date: null, target_weight_kg: null, level: 'beginner',
  trained_lately: true, program_from: '2026-12-01', place: 'gym', equipment: [], days_per_week: 3, training_days: null, split: null, minutes: 45, jumps: false, program_edits: [], push_start: null,
};
const answers = (change: Partial<SavedHealth> = {}): SavedHealth => ({
  heart_condition: false, chest_pain: false, dizziness: false, joint_problem: false, heart_medicine: false, pregnancy: false, recent_birth: false, other_reason: false,
  questions_version: 2, sore_areas: [], needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, ...change,
});
const ran = (performed_on: string, run: number | undefined, seconds = 7200, meters?: number, id = RUN_5K): SavedWorkout =>
  ({ id: `${performed_on}${run}`, name: runName(), performed_on, minutes: 30, exercises: [{ id, name: '', kind: 'clock', perSide: false, sets: [{ seconds, ...(meters && { meters }) }], ...(run !== undefined && { run }) }] });
/** Newest first, as the database sends them. */
const state = (workouts: SavedWorkout[] = [], change: Partial<Profile> = {}, health: SavedHealth | null = answers()) => runState({ ...member, ...change }, health, { today, workouts });
const timed = runDays.filter((d): d is RunDay => d !== '5km');

describe('the weeks', () => {
  it('has 8 weeks with 3 runs and ends with 5 km', () => {
    expect(runWeeks).toHaveLength(8);
    for (const week of runWeeks) expect(week).toHaveLength(3);
    expect(runDays.indexOf('5km')).toBe(23);
  });
  it('gets longer little by little, with an easier run in the middle', () => {
    const longest = runWeeks.slice(0, 7).map((week) => Math.max(...week.map((d) => minutesOfRun(d as RunDay))));
    longest.slice(1).forEach((minutes, i) => { expect(minutes).toBeGreaterThanOrEqual(longest[i]); expect(minutes).toBeLessThanOrEqual(longest[i] * 1.11); });
    for (const [first, middle] of runWeeks.slice(0, 7) as RunDay[][]) expect(mainMinutes(middle)).toBeLessThan(mainMinutes(first));
  });
});

describe('who may run', () => {
  it('leaves the rules for pain, pregnancy, birth, age, weight and the doctor as they are', () => {
    expect(state()).not.toBeNull();
    for (const change of [{ birth_year: 1955 }, { birth_year: null }, { weight_kg: 90 }]) expect(state([], change)).toBeNull();
    expect(state([], {}, null)).toBeNull();
    for (const area of ['knees', 'hips', 'ankles', 'back'] as const) expect(state([], {}, answers({ sore_areas: [area] }))).toBeNull();
    for (const change of [{ pregnancy: true }, { recent_birth: true, needs_doctor: true, doctor_agreed: true }, { needs_doctor: true, doctor_agreed: true }]) expect(state([], {}, answers(change))).toBeNull();
  });
  it('waits for the end of the easy weeks', () => expect(state([], { trained_lately: false })?.wait).toEqual({ why: 'easyWeeks', week: 1 }));
  it('rests after two hard workouts', () => {
    const hard = (date: string): SavedWorkout => ({ id: date, name: 'Trup i plotë A', performed_on: date, minutes: 45, feeling: 'hard', exercises: [{ id: 'squat', name: '', kind: 'weight', perSide: false, sets: [{ kg: 20, reps: 8 }] }] });
    expect(state([hard('2026-12-23'), hard('2026-12-21')])?.wait).toEqual({ why: 'tired' });
  });
});

describe('where a member stands', () => {
  it('goes on after the last run, with a day of rest', () => {
    expect(state()).toMatchObject({ next: 0, behind: 0, finished: false, back: null, wait: null });
    expect(state([ran('2026-12-22', 0)])).toMatchObject({ next: 1, wait: null });
    expect(state([ran('2026-12-23', 0)])).toMatchObject({ next: 1, wait: { why: 'rest', opens: '2026-12-25' } });
    expect(state([ran(today, 0)])?.wait).toEqual({ why: 'rest', opens: '2026-12-26' });
    expect(state([ran('2026-12-23', undefined, 900, undefined, 'activity-run')])?.wait).toEqual({ why: 'rest', opens: '2026-12-25' });
  });
  it('has at most three runs from Monday to Sunday', () => {
    expect(state([ran('2026-12-24', 2), ran('2026-12-22', 1), ran('2026-12-21', 0)])?.wait).toEqual({ why: 'rest', opens: '2026-12-28' });
    expect(state([ran('2026-12-20', 2), ran('2026-12-18', 1), ran('2026-12-16', 0)])).toMatchObject({ next: 3, wait: null });
  });
  it('gives a run again that ended early', () => {
    const planned = minutesOfRun(runDays[0] as RunDay) * 60;
    expect(state([ran('2026-12-22', 0, planned * 0.8)])?.next).toBe(1);
    expect(state([ran('2026-12-22', 0, planned * 0.79)])?.next).toBe(0);
    expect(isEnough(23, 9999)).toBe(false);
    expect(isEnough(23, 1, 5000)).toBe(true);
  });
  it('goes back after a long pause', () => {
    const next = (days: number, run: number) => { const s = state([ran(addDays(today, -days), run)])!; return [s.next, s.back]; };
    expect(next(13, 9)).toEqual([10, null]);
    expect(next(14, 9)).toEqual([6, 'week']);
    expect(next(14, 0)).toEqual([0, 'week']);
    expect(next(28, 9)).toEqual([0, 'start']);
  });
  it('goes on from a week that was repeated', () => expect(state([ran('2026-12-22', 3), ran('2026-12-19', 6)])?.next).toBe(4));
  it('ends with the 5 km and can begin again', () => {
    const end = [ran('2026-12-22', 23, 2280, 5000)];
    expect(state(end)).toMatchObject({ finished: true, behind: 24, next: 0 });
    expect(goalSeconds({ today, workouts: end })).toBe(2280);
    expect(state([ran('2026-12-22', 0), ran('2026-11-22', 23, 2280, 5000)])).toMatchObject({ finished: false, next: 1 });
  });
  it('lets members repeat but not skip', () => {
    const now = state([ran('2026-12-22', 3)])!;
    expect(['1', '4', '5'].map((n) => runNumber(n, now))).toEqual([0, 3, 4]);
    for (const wrong of [null, '', '0', '6', '1.5', 'x']) expect(runNumber(wrong, now)).toBeNull();
    expect(runNumber('24', { ...now, next: 23 })).toBeNull();
    expect([0, 2, 3, 5, 6, 23].map(weekBefore)).toEqual([null, null, 0, 0, 3, 18]);
  });
});

describe('a run', () => {
  it('is as long as it says and beeps only before running', () => {
    for (const planned of timed) {
      const pieces = runTimeline(planned);
      expect(pieces.reduce((sum, p) => sum + p.seconds, 0)).toBe(minutesOfRun(planned) * 60);
      expect(pieces.filter((p) => p.pace === 'fast')).toHaveLength(planned.times);
      let at = 0;
      for (const [i, piece] of pieces.entries()) {
        at += piece.seconds;
        expect(soundsBetween(pieces, at - 4, at).filter((s) => s.accent === 'countdown')).toHaveLength(pieces[i + 1]?.pace === 'fast' ? 3 : 0);
      }
    }
  });
  it('comes on top of the week', () => expect(isExtra(runName())).toBe(true));
});
