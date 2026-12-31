import { describe, expect, it } from 'vitest';
import type { Profile, SavedHealth } from '../account/options';
import { RUN_PLAN } from '../data/activities';
import { isExtra } from '../data/plans';
import { addDays } from './date';
import { GOAL_STEP, LAST_RUN, askedRun, isOffered, goalSeconds, isRunDone, longestRun, placeOf, runMinutes, runPlan, runPlanName, runText, runTimeline, runWeeks, stepOf } from './runPlan';
import type { SavedWorkout } from './training';

const today = '2026-12-24';
const member: Profile = {
  member_number: 7, first_name: 'Arta', avatar: null, sex: 'f', birth_year: 1995, height_cm: 170, weight_kg: 65, sport: 'fitness', goal: 'fitness', target_date: null, target_weight_kg: null, level: 'beginner',
  trained_lately: true, program_from: '2026-12-01', place: 'gym', equipment: [], days_per_week: 3, training_days: null, split: null, minutes: 45, jumps: false, program_edits: [], push_start: null,
};
const answers = (change: Partial<SavedHealth> = {}): SavedHealth => ({
  heart_condition: false, chest_pain: false, dizziness: false, joint_problem: false, heart_medicine: false, pregnancy: false, recent_birth: false, other_reason: false,
  questions_version: 2, sore_areas: [], needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, ...change,
});
const ran = (performed_on: string, step?: number, id = RUN_PLAN): SavedWorkout => ({ id: performed_on, name: runPlanName(), performed_on, minutes: 30, exercises: [{ id, name: '', kind: 'clock', perSide: false, ...(step && { step }), sets: [{ seconds: 1800 }] }] });
const hard = (performed_on: string): SavedWorkout => ({ id: performed_on, name: 'Trup i plotë A', performed_on, minutes: 40, feeling: 'hard', exercises: [{ id: 'squat', name: '', kind: 'weight', perSide: false, sets: [{ kg: 40, reps: 8 }] }] });
const plan = (workouts: SavedWorkout[] = [], change: Partial<Profile> = {}, health: SavedHealth | null = answers()) => runPlan({ ...member, ...change }, health, { today, workouts });

describe('who may start the running program', () => {
  it('is for beginners, but not against the rules for pain, birth, age, weight and the doctor', () => {
    expect(plan()).toEqual({ status: 'ready', last: 0, next: 1, opens: today });
    for (const change of [{ birth_year: 1955 }, { birth_year: null }, { weight_kg: 90 }, { trained_lately: false }]) expect(plan([], change)).toBeNull();
    expect(plan([], {}, null)).toBeNull();
    for (const area of ['knees', 'hips', 'ankles', 'back'] as const) expect(plan([], {}, answers({ sore_areas: [area] }))).toBeNull();
    for (const change of [{ pregnancy: true }, { recent_birth: true }, { needs_doctor: true, doctor_agreed: true, doctor_agreed_on: '2026-01-01' }]) expect(plan([], {}, answers(change))).toBeNull();
  });
  it('waits after two hard workouts', () => expect(plan([hard('2026-12-23'), hard('2026-12-21')])!.status).toBe('easier'));
  it('is offered to advanced members only once they began it', () => {
    expect(isOffered({ level: 'advanced' }, plan()!)).toBe(false);
    expect(isOffered({ level: 'advanced' }, plan([ran('2026-12-20', 1)])!)).toBe(true);
    expect(isOffered(member, plan()!)).toBe(true);
  });
});

describe('from run to run', () => {
  it('keeps a day of rest, and three runs in seven days', () => {
    expect(plan([ran(today, 1)])).toMatchObject({ status: 'rest', opens: '2026-12-26', next: 2 });
    expect(plan([ran('2026-12-23', 1)])).toMatchObject({ status: 'rest', opens: '2026-12-25' });
    expect(plan([ran('2026-12-22', 1)])).toMatchObject({ status: 'ready', opens: today });
    expect(plan([ran('2026-12-22', 3), ran('2026-12-20', 2), ran('2026-12-18', 1)])).toMatchObject({ status: 'rest', opens: '2026-12-25' });
    expect(plan([ran('2026-12-23', undefined, 'activity-run')])!.status).toBe('rest');
  });
  it('goes on after the last finished run, also after a repeated week', () => {
    expect(plan([ran('2026-12-20'), ran('2026-12-18', 4)])).toMatchObject({ last: 4, next: 5 });
    expect(plan([ran('2026-12-20', 4), ran('2026-12-10', 9)])).toMatchObject({ last: 4, next: 5 });
    expect(plan([ran(addDays(today, -9), LAST_RUN)])).toMatchObject({ last: LAST_RUN, next: GOAL_STEP });
  });
  it('ends with 5 km, which have no clock', () => {
    const [before, after] = [[ran('2026-12-20', LAST_RUN)], [ran('2026-12-22', GOAL_STEP), ran('2026-12-20', LAST_RUN)]];
    expect(plan(before)).toMatchObject({ status: 'ready', next: GOAL_STEP });
    expect(plan([ran('2026-12-23', LAST_RUN)])!.status).toBe('rest');
    expect(plan(after)).toMatchObject({ last: GOAL_STEP, next: GOAL_STEP });
    expect([goalSeconds(before), goalSeconds(after)]).toEqual([undefined, 1800]);
    expect(askedRun(String(LAST_RUN), plan(after)!)).toBe(LAST_RUN);
    expect(askedRun(String(GOAL_STEP), plan(after)!)).toBeNull();
  });
  it('opens only the runs up to the next one', () => {
    const now = plan([ran('2026-12-20', 4)])!;
    expect(['1', '5'].map((text) => askedRun(text, now))).toEqual([1, 5]);
    for (const wrong of [null, '', '0', '6', '1.5', 'x', '-1']) expect(askedRun(wrong, now)).toBeNull();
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
