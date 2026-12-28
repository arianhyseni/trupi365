import { describe, expect, it } from 'vitest';
import type { Profile, SavedHealth } from '../account/options';
import { FASTER_WALK } from '../data/activities';
import { isExtra } from '../data/plans';
import { soundsBetween } from './beat';
import { fastTimes, fasterWalk, fasterWalkName, walkMinutes, walkTimeline } from './fasterWalk';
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
const walked = (performed_on: string, id = FASTER_WALK): SavedWorkout => ({ id: performed_on, name: fasterWalkName(), performed_on, minutes: 30, exercises: [{ id, name: '', kind: 'clock', perSide: false, sets: [{ seconds: 1800 }] }] });
const may = (change: Partial<Profile> = {}, health: SavedHealth | null = answers(), workouts: SavedWorkout[] = [], date = today) => fasterWalk({ ...member, ...change }, health, { today, workouts }, date);

describe('who may walk with faster minutes', () => {
  it('leaves the rules for pain, birth, age, weight and the doctor as they are', () => {
    expect(may()).toBe('yes');
    for (const change of [{ birth_year: 1955 }, { birth_year: null }, { weight_kg: 90 }, { trained_lately: false }]) expect(may(change)).toBe('no');
    expect(may({}, null)).toBe('no');
    for (const area of ['knees', 'hips', 'ankles', 'back'] as const) expect(may({}, answers({ sore_areas: [area] }))).toBe('no');
    expect(may({}, answers({ sore_areas: ['shoulders'] }))).toBe('yes');
    for (const change of [{ pregnancy: true }, { recent_birth: true }, { needs_doctor: true, doctor_agreed: true, doctor_agreed_on: '2026-01-01' }]) expect(may({}, answers(change))).toBe('no');
  });
  it('takes turns with the steady walk', () => {
    expect(may({}, answers(), [walked(today)])).toBe('rest');
    expect(may({}, answers(), [walked('2026-12-23')])).toBe('rest');
    expect(may({}, answers(), [walked('2026-12-22')])).toBe('yes');
    expect(may({}, answers(), [walked(today)], '2026-12-26')).toBe('yes');
    expect(may({}, answers(), [walked(today, 'activity-walk')])).toBe('yes');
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
