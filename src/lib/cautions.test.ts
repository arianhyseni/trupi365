import { describe, expect, it } from 'vitest';
import type { Profile, SavedHealth } from '../account/options';
import { FASTER_WALK, RUN_PLAN, SWIM_PLAN } from '../data/activities';
import { cautionsFor, mustAsk, runLevel, type Demanding } from './cautions';
import { addDays } from './date';
import { isTooLong, nextRunDay, runLoad, tooMuch } from './runLoad';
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
const did = (daysAgo: number, id = 'activity-run', set: { seconds: number; meters?: number } = { seconds: 1800 }): SavedWorkout => ({ id: `${id}${daysAgo}`, name: 'Vrapim', performed_on: addDays(today, -daysAgo), minutes: 30, exercises: [{ id, name: '', kind: 'clock', perSide: false, sets: [set] }] });
const ids = (activity: Demanding, change: Partial<Profile> = {}, health: SavedHealth | null = answers(), workouts: SavedWorkout[] = []) => cautionsFor(activity, { ...member, ...change }, health, { today, workouts }).map((c) => c.id);

describe('what members hear before an activity', () => {
  it('is nothing for healthy members of every level and sport', () => {
    for (const level of ['beginner', 'middle', 'advanced'] as const) for (const activity of ['run', 'walk', 'hiit', 'timer', 'swim'] as const) expect(ids(activity, { level })).toEqual([]);
  });
  it('names age, weight, pain, a birth, the doctor, the first weeks and missing answers', () => {
    expect(ids('run', { birth_year: 1955 })).toContain('age');
    expect(ids('run', { weight_kg: 90 })).toEqual(['weight']);
    expect(ids('run', { trained_lately: false })).toEqual(['easy']);
    expect(ids('run', { birth_year: null })).toEqual(['answers']);
    expect(ids('run', {}, null)).toEqual(['answers']);
    for (const area of ['knees', 'hips', 'ankles', 'back'] as const) expect(ids('run', {}, answers({ sore_areas: [area] }))).toEqual(['sore']);
    expect(ids('run', {}, answers({ sore_areas: ['shoulders'] }))).toEqual([]);
    const agreed = { needs_doctor: true, doctor_agreed: true, doctor_agreed_on: '2026-01-01' };
    expect(ids('hiit', {}, answers(agreed))).toEqual(['doctor']);
    expect(ids('hiit', {}, answers({ ...agreed, recent_birth: true }))).toContain('birth');
  });
  it('keeps hard classes and fast walks apart', () => {
    expect(ids('hiit', {}, answers(), [did(1, 'hiit')])).toEqual(['hiit']);
    expect(ids('hiit', {}, answers(), [did(2, 'hiit')])).toEqual([]);
    expect(ids('hiit', { sport: 'crossfit' })).toEqual(['sport']);
    expect(ids('walk', {}, answers(), [did(1, FASTER_WALK)])).toEqual(['walked']);
  });
  it('lets nobody start in pregnancy or before the doctor agreed', () => {
    expect(mustAsk(answers({ pregnancy: true, needs_doctor: true }))).toBe('pregnancy');
    expect(mustAsk(answers({ needs_doctor: true }))).toBe('doctor');
    expect([mustAsk(null), mustAsk(answers()), mustAsk(answers({ needs_doctor: true, doctor_agreed: true }))]).toEqual([null, null, null]);
  });
});

describe('before a swim', () => {
  it('sore shoulders count and sore knees do not', () => {
    for (const area of ['neck', 'shoulders', 'back'] as const) expect(ids('swim', {}, answers({ sore_areas: [area] }))).toEqual(['sore']);
    expect(ids('swim', { weight_kg: 90 }, answers({ sore_areas: ['knees'] }))).toEqual([]);
  });
  it('a day of rest belongs between two', () => {
    expect([0, 1, 2].map((n) => ids('swim', {}, answers(), [did(n, SWIM_PLAN)]))).toEqual([['swam'], ['swam'], []]);
  });
});

describe('too much running', () => {
  const runs = (...days: number[]) => days.map((n) => did(n));
  const why = (level: Profile['level'], ...days: number[]) => tooMuch(runLoad(runs(...days), today), level);
  it('is counted by level', () => {
    expect([why('beginner', 1), why('beginner', 2), why('beginner', 2, 4, 6), why('beginner', 2, 4, 7)]).toEqual(['row', null, 'week', null]);
    expect([why('middle', 1), why('middle', 1, 2), why('middle', 1, 3, 4, 6)]).toEqual([null, 'row', 'week']);
    expect([why('advanced', 1, 2), why('advanced', 1, 2, 3), why('advanced', 1, 2, 4, 5, 6)]).toEqual([null, 'row', 'week']);
    expect(why('advanced', 0)).toBe('today');
  });
  it('counts runs of the program and two on one day once', () => {
    expect(runLoad([did(1, RUN_PLAN), did(1), did(3, 'activity-walk')], today)).toEqual({ today: false, row: 1, week: 1 });
  });
  it('says when the next run is fine', () => {
    const next = (level: Profile['level'], ...days: number[]) => nextRunDay({ today, workouts: runs(...days) }, level);
    expect([next('beginner'), next('beginner', 0), next('beginner', 2, 4, 6), next('advanced', 0)]).toEqual([today, '2026-12-26', '2026-12-25', '2026-12-25']);
  });
  it('is a caution, and careful members have the limits of beginners', () => {
    expect(ids('run', { level: 'advanced' }, answers(), runs(1, 2, 3))).toEqual(['row']);
    expect(runLevel({ ...member, level: 'advanced', birth_year: 1955 }, answers(), { today, workouts: [] })).toBe('beginner');
  });
  it('is also one run that is much longer than the others', () => {
    const before = [did(3, 'activity-run', { seconds: 1800, meters: 5000 })];
    expect(isTooLong({ seconds: 2000, meters: 5500 }, today, before)).toBe(false);
    expect(isTooLong({ seconds: 2000, meters: 5600 }, today, before)).toBe(true);
    expect(isTooLong({ seconds: 1981 }, today, before)).toBe(true);
    expect(isTooLong({ seconds: 1200 }, today, [did(3, 'activity-run', { seconds: 600 })])).toBe(false);
    expect([isTooLong({ seconds: 9000 }, today, []), isTooLong({ seconds: 9000 }, today, [did(31)])]).toEqual([false, false]);
    expect(ids('run', {}, answers(), [did(2, 'activity-run', { seconds: 3600 }), did(9)])).toEqual(['long']);
    expect(ids('run', {}, answers(), [did(2, RUN_PLAN, { seconds: 3600 }), did(9)])).toEqual([]);
  });
});
