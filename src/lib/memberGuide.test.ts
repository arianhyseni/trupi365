import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Profile, SavedHealth } from '../account/options';
import { addDays } from './date';
import { asUsual, readGuide } from './guideMemory';
import { daysInARow, fittingDays, goalStart, isFarMore, messageFor, winsOf, type GuideInput } from './memberGuide';
import { stageOf } from './program';
import { comebackOf, programWeek } from './progress';
import type { SavedWorkout } from './training';

/** A Friday. */
const today = '2027-01-01';
const profile: Profile = {
  member_number: 7, first_name: 'Arta', avatar: null, sex: 'f', birth_year: 1995, height_cm: 170, weight_kg: 75, sport: 'fitness', goal: 'fitness', target_date: null, target_weight_kg: null, level: 'middle',
  trained_lately: true, program_from: '2026-06-01', place: 'gym', equipment: [], days_per_week: 3, training_days: null, split: null, minutes: 45, jumps: false, program_edits: [], push_start: null,
};
const health = (change: Partial<SavedHealth> = {}): SavedHealth => ({
  heart_condition: false, chest_pain: false, dizziness: false, joint_problem: false, heart_medicine: false, pregnancy: false, recent_birth: false, other_reason: false,
  questions_version: 2, sore_areas: [], needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, ...change,
});
/** One workout so many days ago. With a weight, a bench press. */
const ago = (days: number, { kg, id, ...change }: Partial<SavedWorkout> & { kg?: number; id?: string } = {}): SavedWorkout => ({
  id: `${days}`, name: 'Shtytje (Push)', performed_on: addDays(today, -days), minutes: 30,
  exercises: [{ id: id ?? 'bench', name: 'Bench', kind: id ? 'clock' : 'weight', perSide: false, sets: [id ? { seconds: 1800 } : { kg: kg ?? 40, reps: 8 }] }], ...change,
});
const all = (...days: number[]) => days.map((d) => ago(d));
/** Every Monday, Wednesday and Friday of the last weeks. */
const regular = (weeks: number, kgOf: (week: number) => number = () => 40) =>
  Array.from({ length: weeks }, (_, w) => [0, 2, 4].map((d) => ago(7 * w + d, { kg: kgOf(w) }))).flat();
const input = (workouts: SavedWorkout[], change: Partial<GuideInput> = {}): GuideInput => ({
  profile, health: health(), training: { today, workouts }, planned: 3, own: false, notes: [], lastTest: today, memory: {}, ...change,
});
const say = (...args: Parameters<typeof input>) => messageFor(input(...args));

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) });
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('coming back', () => {
  const at = (...days: number[]) => comebackOf({ today, workouts: all(...days) })?.easy ?? null;
  it('starts more easily the longer the break was', () => {
    expect([at(6), at(7), at(13), at(14), at(27), at(28), at(200), at()]).toEqual([null, 'first', 'first', 'week', 'week', 'weeks', 'weeks', null]);
  });
  it('lasts for one workout, one week or two weeks', () => {
    expect([at(0, 7), at(1, 9), at(6, 20), at(7, 21), at(3, 6, 9, 13, 41), at(4, 7, 10, 14, 42)]).toEqual([null, null, 'week', null, 'weeks', null]);
  });
  it('is no break when someone always trains once a week', () => {
    expect([at(7, 14, 21), at(7, 14, 17)]).toEqual([null, null]);
    expect(at(7, 10, 13)).toBe('first');
  });
  it('takes weeks with only walks for a break, also with a walk today', () => {
    const walks = [0, 1, 2, 5, 9, 14, 20, 26, 30].map((d) => ago(d, { id: 'activity-walk', name: 'Ecje' }));
    const back = (...days: number[]) => comebackOf({ today, workouts: [...walks, ...all(...days)] })?.easy ?? null;
    expect([back(6), back(7), back(20), back(35), back(1, 35), back()]).toEqual([null, 'first', 'week', 'weeks', 'weeks', null]);
    expect(stageOf(profile, health(), { today, workouts: [...walks, ...all(35)] }).returning?.easy).toBe('weeks');
  });
  it('gives beginners their four easy weeks again after 28 days, also those who had not finished them', () => {
    const beginner = { ...profile, level: 'beginner' as const };
    const stage = (of: Profile, ...days: number[]) => stageOf(of, health(), { today, workouts: all(...days) });
    expect(stage(beginner, 36)).toMatchObject({ week: 1, easy: true });
    expect(stage(beginner, 36, 60, 90, 120)).toMatchObject({ week: 1, easy: true });
    expect(stage(beginner, 20, 24)).toMatchObject({ week: 4, easy: false });
    expect(stage(profile, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66).week).toBe(10);
    expect(programWeek({ today, workouts: all(1, 5, 9, 50) }, '2026-06-01')).toEqual({ week: 2, again: true });
  });
  it('lets members keep the usual workout, but not from 65 or with a doctor\'s yes', () => {
    const training = { today, workouts: all(20, 24, 28) };
    const last = comebackOf(training)!.last;
    expect(stageOf(profile, health(), training).returning?.easy).toBe('week');
    asUsual(profile.member_number, last);
    expect(stageOf(profile, health(), training).returning).toBeNull();
    expect(stageOf({ ...profile, birth_year: 1950 }, health(), training).returning?.easy).toBe('week');
    expect(stageOf(profile, health({ needs_doctor: true, doctor_agreed: true }), training).returning?.easy).toBe('week');
    expect(messageFor(input(training.workouts, { memory: readGuide(7) })).kind).not.toBe('back');
  });
  it('asks about the health first after a long break, then says how it starts', () => {
    const last = addDays(today, -40);
    expect(say(all(40, 42))).toEqual({ kind: 'health', last });
    expect(say(all(40, 42), { memory: { quiet: { [`health ${last}`]: today } } })).toMatchObject({ kind: 'back', easy: 'weeks', may: true });
    expect(say(all(40, 42), { profile: { ...profile, level: 'beginner' }, memory: { quiet: { [`health ${last}`]: today } } })).toMatchObject({ kind: 'back', easy: 'again' });
    expect(say(all(8, 10), { profile: { ...profile, birth_year: 1950 } })).toMatchObject({ kind: 'back', easy: 'first', may: false });
  });
});

describe('too much', () => {
  it('warns after 7 days in a row, and beginners after 5', () => {
    expect(say(all(1, 2, 3, 4, 5, 6, 7))).toEqual({ kind: 'row', days: 7, today: false });
    expect(say(all(0, 1, 2, 3, 4, 5, 6))).toEqual({ kind: 'row', days: 7, today: true });
    expect(say(all(1, 2, 3, 4, 5)).kind).not.toBe('row');
    expect(say(all(1, 2, 3, 4, 5), { profile: { ...profile, level: 'beginner' } })).toMatchObject({ kind: 'row', days: 5 });
  });
  it('counts walks and yoga as rest', () => {
    expect(daysInARow({ today, workouts: [ago(1), ago(2, { id: 'activity-walk' }), ago(3)] }).days).toBe(1);
  });
  it('stays quiet for a week after "Vazhdoj", and for the day after "Pushoj sot"', () => {
    const row = all(1, 2, 3, 4, 5, 6, 7);
    expect(say(row, { memory: { quiet: { rest: addDays(today, -6) } } }).kind).not.toBe('row');
    expect(say(row, { memory: { quiet: { rest: addDays(today, -7) } } }).kind).toBe('row');
    expect(say(row, { memory: { quiet: { today } } }).kind).not.toBe('row');
  });
  it('sees a week with far more minutes than usual, but not without all minutes', () => {
    const long = (change: Partial<SavedWorkout>) => [ago(0, change), ago(2, change), ago(4, change), ...regular(6).slice(3)];
    expect(isFarMore({ today, workouts: long({ minutes: 60 }) })).toBe(true);
    expect(isFarMore({ today, workouts: long({ minutes: 45 }) })).toBe(false);
    expect(isFarMore({ today, workouts: long({ minutes: null }) })).toBe(false);
    expect(isFarMore({ today, workouts: long({ minutes: 60 }).slice(0, 9) })).toBe(false);
  });
  it('explains the lighter workout after two hard ones', () => {
    expect(say([ago(1, { feeling: 'hard' }), ago(3, { feeling: 'hard' })])).toMatchObject({ kind: 'tired', may: true });
  });
});

describe('the days that fit', () => {
  it('offers what was really trained in three short weeks, at least two days', () => {
    // Mondays and Wednesdays of the three weeks before this one.
    const dates = [9, 11, 16, 18, 23, 25].map((d) => addDays(today, -d));
    expect(fittingDays(dates, 3, today)).toBe(2);
    expect(fittingDays(dates, 2, today)).toBeNull();
    expect(fittingDays(dates.slice(0, 4), 3, today)).toBeNull();
    expect(say(all(2, 9, 11, 16, 18, 23, 25))).toEqual({ kind: 'days', days: 2 });
  });
});

describe('praise', () => {
  const ids = (...args: Parameters<typeof input>) => winsOf(input(...args)).map((w) => w.id);
  it('praises the first, the 10th and every 100th workout, for a week', () => {
    expect(ids(all(0))).toEqual(['done 1']);
    expect(ids(all(8))).toEqual([]);
    const many = (count: number) => Array.from({ length: count }, (_, i) => ago(3 * i));
    expect([10, 12, 13, 25, 100, 300, 301, 250].map((n) => winsOf(input(many(n), { planned: 0, profile: { ...profile, program_from: today } })).map((w) => (w.kind === 'count' ? w.count : w.kind))))
      .toEqual([[10], [10], [], [25], [100], [300], [300], []]);
  });
  it('never counts walks and yoga, which a watch brings by itself', () => {
    const walks = Array.from({ length: 9 }, (_, i) => ago(i % 4, { id: 'activity-walk', name: 'Ecje' }));
    expect(ids([...walks, ago(3)])).toEqual(['done 1']);
    expect(ids(walks)).toEqual([]);
    expect(say(walks)).toMatchObject({ kind: 'next', left: 3, first: true, goal: { done: 0 } });
  });
  it('praises full weeks in a row', () => {
    expect(ids(regular(4), { profile: { ...profile, goal: 'muscle' } })).toContain(`weeks 4 ${addDays(today, -25)}`);
    expect(ids(regular(5)).filter((id) => id.startsWith('weeks'))).toEqual([]);
  });
  it('tells each one once', () => {
    expect(say(all(0))).toMatchObject({ kind: 'win', win: { kind: 'count', count: 1 } });
    expect(say(all(0), { memory: { praised: ['done 1'] } })).toEqual({ kind: 'next', left: 2, first: false, goal: { unit: 'weeks', done: 0, of: 12 } });
  });
  it('follows the weight from the first note to the target', () => {
    const light = { ...profile, goal: 'weight' as const, target_weight_kg: 70, program_from: '2026-12-01' };
    const notes = [{ noted_on: '2026-12-01', kg: 80 }, { noted_on: '2026-12-15', kg: 76 }, { noted_on: '2026-12-30', kg: 75 }];
    expect(ids(regular(5), { profile: light, notes })).toContain('half weight 70 2026-12-01');
    expect(ids(regular(5), { profile: light, notes: [...notes, { noted_on: today, kg: 70 }] })).toContain('goal weight 70 2026-12-01');
    expect(ids(regular(5), { profile: light, notes, health: health({ recent_birth: true }) }).some((id) => id.startsWith('half weight 70'))).toBe(false);
  });
  it('starts the next goal from today', () => {
    const next = { ...profile, goal: 'weight' as const, target_weight_kg: 65 };
    const notes = [{ noted_on: '2026-12-01', kg: 80 }, { noted_on: today, kg: 70 }];
    expect(goalStart(input([], { profile: next, notes, memory: { goal: { key: 'weight 70', since: '2026-12-01', noted: '2026-12-01' } } }))).toEqual({ key: 'weight 65', since: today, noted: today });
  });
  it('needs 20% more on the main exercise for strength', () => {
    const strong = { ...profile, goal: 'strength' as const };
    expect(ids(regular(6, (w) => 46 - w), { profile: strong })).toContain('half strength 2026-06-01');
    expect(ids(regular(6, (w) => (w ? 45 - w : 48)), { profile: strong })).toContain('goal strength 2026-06-01');
    expect(ids(regular(3, (w) => 50 - 5 * w), { profile: strong }).some((id) => /^(goal|half)/.test(id))).toBe(false);
  });
  it('asks for the next goal once it is reached', () => {
    const goal = regular(20);
    expect(say(goal, { memory: { praised: [], quiet: {} } }).kind).toBe('nextGoal');
    expect(say(goal, { memory: { quiet: { nextGoal: today } } }).kind).toBe('next');
  });
});

describe('stuck', () => {
  const light = { ...profile, goal: 'weight' as const, target_weight_kg: 70 };
  const same = [{ noted_on: '2026-12-02', kg: 80 }, { noted_on: '2026-12-30', kg: 80 }];
  it('offers the food, and walking four weeks later', () => {
    const at = (quiet?: Record<string, string>) => say(regular(5), { profile: light, notes: same, memory: { quiet } });
    expect(at()).toEqual({ kind: 'stuck', offer: 'food' });
    expect(at({ food: addDays(today, -10) }).kind).toBe('next');
    expect(at({ food: addDays(today, -28) })).toEqual({ kind: 'stuck', offer: 'walk' });
  });
  it('offers the test or other exercises when no weight goes up', () => {
    const strong = { ...profile, goal: 'muscle' as const };
    expect(say(regular(5), { profile: strong, lastTest: null })).toEqual({ kind: 'stuck', offer: 'test' });
    expect(say(regular(5), { profile: strong })).toEqual({ kind: 'stuck', offer: 'swap' });
    expect(say(regular(5, (w) => 50 - w), { profile: strong }).kind).toBe('next');
  });
});
