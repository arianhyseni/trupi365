import { describe, expect, it } from 'vitest';
import type { Profile, SavedHealth } from '../account/options';
import { en } from '../i18n/en';
import { extraClassNames, isExtra } from '../data/plans';
import { chosenHiit, extraAerobics, extraHiit, hardDay, restOffers } from './restDay';
import type { SavedWorkout } from './training';
import type { WeekWorkout } from './week';
import { planWeek } from './weekDone';

const member: Profile = {
  member_number: 7, first_name: 'Arta', avatar: null, sex: 'f', birth_year: 1995, height_cm: 170, weight_kg: 65, sport: 'fitness', goal: 'fitness', target_date: null, target_weight_kg: null, level: 'middle',
  trained_lately: true, program_from: '2026-12-01', place: 'gym', equipment: [], days_per_week: 3, training_days: null, split: null, minutes: 45, jumps: false, program_edits: [], push_start: null,
};
const answers = (change: Partial<SavedHealth> = {}): SavedHealth => ({
  heart_condition: false, chest_pain: false, dizziness: false, joint_problem: false, heart_medicine: false, pregnancy: false, recent_birth: false, other_reason: false,
  questions_version: 2, sore_areas: [], needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, ...change,
});
const workout = (name: string, main: string[]): WeekWorkout => ({
  name, circuit: false, intro: [], exercises: [{ name, link: '', dose: '', sets: 3, main, helping: [], plan: { id: 'x' } }],
} as unknown as WeekWorkout);
const upper = workout('Push', ['chest']);
const legs = workout('Këmbë', ['quadriceps']);
/** Legs on Monday, the upper body on Wednesday and Friday. Saturday touches Friday and Sunday touches Monday. */
const week = { days: [0, 2, 4], workouts: [legs, upper, upper] };
/** Thursday. */
const today = '2026-12-24';
const none = { today, workouts: [] as SavedWorkout[] };
const saved = (performed_on: string, name: string, id: string): SavedWorkout => ({ id: performed_on, name, performed_on, minutes: 20, exercises: [{ id, name, kind: 'clock', perSide: false, sets: [{ seconds: 1200 }] }] });
const offers = (change: Partial<Profile> = {}, health: SavedHealth | null = answers(), day = 3, training = none) => restOffers(day, week, { ...member, ...change }, health, training).map((o) => o.id);

describe('the day for something hard', () => {
  it('is never beside a leg day, also over Sunday', () => {
    expect(hardDay(week)).toBe(3);
    expect(hardDay({ days: [0, 2, 4], workouts: [legs, legs, legs] })).toBeNull();
    expect(hardDay({ days: [0, 3], workouts: [legs, legs] })).toBe(5);
  });
});

describe('choices for a rest day', () => {
  it('gives careful members only gentle movement', () => {
    const careful: [Partial<Profile>, SavedHealth | null][] = [
      [{ level: 'beginner' }, answers()], [{ birth_year: 1955 }, answers()], [{ weight_kg: 90 }, answers()], [{ trained_lately: false }, answers()],
      [{}, answers({ needs_doctor: true, doctor_agreed: true, doctor_agreed_on: '2026-01-01' })],
      [{}, answers({ recent_birth: true, needs_doctor: true, doctor_agreed: true, doctor_agreed_on: '2026-01-01' })], [{}, null], [{ birth_year: null }, answers()],
    ];
    for (const [change, health] of careful) for (const level of ['middle', 'advanced'] as const) {
      const profile = { level, ...change };
      for (const day of [1, 3, 5, 6]) expect(offers(profile, health, day)).toEqual(['activeRest', 'walk', 'aerobics']);
      expect(extraHiit({ ...member, ...profile }, health, none)).toBeNull();
    }
  });
  it('gives nothing in pregnancy or before the doctor agreed', () => {
    expect(offers({}, answers({ pregnancy: true }))).toEqual([]);
    expect(offers({}, answers({ needs_doctor: true }))).toEqual([]);
  });
  it('gives one hard thing a week, and only advanced members a hard run', () => {
    expect(offers()).toEqual(['activeRest', 'bike', 'hiit']);
    expect(offers({ level: 'advanced' })).toEqual(['activeRest', 'hardRun', 'hiit']);
    expect(offers({ level: 'advanced', goal: 'muscle' })).toEqual(['activeRest', 'hardBike', 'hiit']);
    for (const day of [1, 5, 6]) expect(offers({ level: 'advanced' }, answers(), day).filter((id) => /hard|hiit/.test(id))).toEqual([]);
  });
  it('gives no second HIIT class in a week or within 48 hours', () => {
    for (const date of ['2026-12-21', '2026-12-22', '2026-12-23']) expect(offers({}, answers(), 3, { today, workouts: [saved(date, 'Orë HIIT shtesë', 'hiit')] })).not.toContain('hiit');
    expect(offers({}, answers(), 3, { today, workouts: [saved('2026-12-20', 'Biçikletë', 'activity-bike'), saved('2026-12-17', 'Orë HIIT shtesë', 'hiit')] })).toContain('hiit');
  });
  it('gives HIIT and functional members nothing hard on top', () => {
    for (const sport of ['hiit', 'crossfit'] as const) for (const day of [1, 3, 5, 6]) expect(offers({ sport, level: 'advanced' }, answers(), day).filter((id) => /hard|hiit/.test(id))).toEqual([]);
  });
  it('gives no running with sore legs or back, and puts it last for strength', () => {
    for (const area of ['knees', 'hips', 'ankles', 'back'] as const) for (const day of [1, 3, 5, 6]) expect(offers({ level: 'advanced' }, answers({ sore_areas: [area] }), day).filter((id) => /[rR]un/.test(id))).toEqual([]);
    expect(offers({ level: 'advanced' }, answers(), 1)[1]).toBe('run');
    expect(offers({ level: 'advanced', goal: 'muscle' }, answers(), 1)[1]).toBe('bike');
    expect(offers({}, answers(), 1)[1]).toBe('walkRun');
  });
  it('offers no run to members who ran enough', () => {
    const runs = (...days: string[]) => ({ today, workouts: days.map((day) => saved(day, 'Vrapim', 'activity-run')) });
    expect(offers({}, answers(), 1)).toContain('walkRun');
    expect(offers({ level: 'advanced' }, answers(), 3, runs('2026-12-23', '2026-12-22', '2026-12-21')).filter((id) => /[rR]un/.test(id))).toEqual([]);
    expect(offers({ level: 'advanced' }, answers(), 3, runs('2026-12-22'))).toContain('hardRun');
  });
  it('leaves swimming out with sore shoulders', () => {
    expect(restOffers(3, week, member, answers({ sore_areas: ['shoulders'] }), none)[0].noSwim).toBe(true);
  });
  it('gives only rest on the last free day of a full week', () => {
    const full = { days: [0, 1, 2, 3, 4, 5], workouts: Array(6).fill(upper) };
    expect(restOffers(6, full, { ...member, days_per_week: 6 }, answers(), none).map((o) => o.id)).toEqual(['easyWalk', 'easyBike', 'easySwim']);
  });
  it('starts losing weight with 60 minutes a week', () => {
    const [, walk] = restOffers(1, week, { ...member, goal: 'weight', level: 'beginner' }, answers(), none);
    expect(walk.minutes).toEqual([15]);
  });
});

describe('a class on a rest day', () => {
  it('never has jumps and stays short', () => {
    const hiit = extraHiit({ ...member, level: 'advanced' }, answers(), none);
    expect(hiit?.jumps).toBe(false);
    expect(hiit?.minutes).toBeLessThanOrEqual(20);
    expect(extraAerobics(member, answers(), none)).toMatchObject({ hiLo: false, minutes: 30 });
    for (const day of [1, 3, 5, 6]) expect(offers({ sport: 'aerobics' }, answers(), day)).not.toContain('aerobics');
    // Members who choose a class themselves get it, also when the site would not offer it.
    for (const change of [{ sport: 'hiit' }, { level: 'beginner' }, { birth_year: 1955 }] as Partial<Profile>[]) expect(chosenHiit({ ...member, ...change }, answers(), none)).toMatchObject({ jumps: false });
  });
  it('comes on top of the week and takes no workout away', () => {
    for (const name of Object.values(extraClassNames)) {
      expect(isExtra(name) && isExtra(en[name])).toBe(true);
      expect(planWeek(week.days, week.workouts, [saved('2026-12-24', name, 'hiit')], today)).toEqual(planWeek(week.days, week.workouts, [], today));
    }
  });
});
