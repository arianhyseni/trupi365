import { describe, expect, it } from 'vitest';
import { goals, levels, minuteOptions, soreAreas, type SoreArea } from '../account/options';
import { jumpRows, moves, rows, type Move } from '../data/hiitProgram';
import { fewDayOptions, trainingDays } from '../data/plans';
import { soundsBetween } from './beat';
import { HIIT_DAYS, buildHiitProgram, hiitTimeline } from './hiit';
import type { Training } from './progress';
import type { Feeling, LoggedExercise } from './training';
import { hiitPlans, hiitWeek, isHiit } from './week';

type Member = Parameters<typeof buildHiitProgram>[0];
type Health = Parameters<typeof buildHiitProgram>[1];
const values = <T,>(options: readonly { value: T }[]) => options.map((o) => o.value);
const well = (sore_areas: SoreArea[] = []) => ({ needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, pregnancy: false, recent_birth: false, sore_areas });
const member: Member = {
  member_number: 1, birth_year: 1995, trained_lately: true, program_from: '2026-06-01', height_cm: 168, weight_kg: 62,
  goal: 'fitness', level: 'middle', place: 'home', equipment: [], days_per_week: 3, minutes: 30,
};
const today = '2026-12-25';
const before = (days: number) => new Date(Date.UTC(2026, 11, 25 - days)).toISOString().slice(0, 10);
const trained = (id: string, ...classes: [number, Feeling?][]): Training => ({
  today, workouts: classes.map(([days, feeling], i) => ({ id: String(i), name: 'A', performed_on: before(days), minutes: 30, feeling, exercises: [{ id, name: id, kind: 'clock', perSide: false, sets: [] } as unknown as LoggedExercise] })),
});
/** A workout every five days from the first one on, so there is no break. */
const steady = (first: number, ...more: [number, Feeling?][]): [number, Feeling?][] =>
  [...more, ...Array.from({ length: Math.floor(first / 5) + 1 }, (_, i): [number] => [first - 5 * i])].filter(([days], i) => days > 0 || i < more.length || first === 0).sort(([a], [b]) => a - b);
const inWeek = (week: number, ...more: [number, Feeling?][]) => trained('hiit', ...steady((week - 1) * 7, ...more));
function ready(profile: Partial<Member> = {}, health: Health = well(), training = trained('hiit')) {
  const program = buildHiitProgram({ ...member, ...profile }, health, training);
  if (program.status !== 'ready') throw new Error(program.status);
  return program;
}
const classOf = (...args: Parameters<typeof ready>) => ready(...args).class;
const jumping = new Set<string>(jumpRows.flat());

describe('buildHiitProgram', () => {
  it('fills the minutes of every member and leaves out moves for sore areas', () => {
    let n = 0;
    for (const goal of values(goals)) for (const level of values(levels)) for (const minutes of values(minuteOptions)) for (const birth_year of [1995, 1955])
      for (const sore of [[], ['knees'], ['wrists'], ['neck'], ['shoulders', 'back']] as SoreArea[][]) for (const week of [1, 4, 9, 30]) {
        const program = ready({ member_number: ++n, goal, level, minutes, birth_year }, well(sore), inWeek(week));
        for (const lesson of [program.class, program.jumps]) {
          if (!lesson) continue;
          const total = hiitTimeline(lesson).reduce((sum, s) => sum + s.seconds, 0) / 60;
          expect(Math.abs(total - lesson.minutes), JSON.stringify({ level, minutes, sore, week, total })).toBeLessThan(1);
          expect(lesson.minutes).toBeLessThanOrEqual(minutes);
          expect(lesson.work + lesson.rest).toBe(60);
          for (const round of lesson.rounds) {
            expect(new Set(round).size, JSON.stringify({ round, sore })).toBe(4);
            for (const id of round) expect((moves[id] as Move).avoid.some((area) => sore.includes(area)), id).toBe(false);
          }
        }
      }
  });

  it('never gives a jump without the choice for it', () => {
    for (let member_number = 1; member_number < 300; member_number++) for (const level of values(levels))
      expect(classOf({ member_number, level }, well(), inWeek(8)).rounds.flat().some((id) => jumping.has(id))).toBe(false);
  });

  it('offers jumps only to advanced members without a reason against them', () => {
    const advanced = { level: 'advanced' } as const;
    expect(ready(advanced).jumps?.rounds.flat().filter((id) => jumping.has(id)).length).toBeGreaterThan(3);
    expect(ready().jumps).toBeNull();
    expect(ready({ ...advanced, trained_lately: false }).jumps).toBeNull();
    expect(ready({ ...advanced, birth_year: null }).jumps).toBeNull();
    expect(ready({ ...advanced, birth_year: 1955 }).jumps).toBeNull();
    expect(ready({ ...advanced, weight_kg: 90 }).jumps).toBeNull();
    for (const area of ['knees', 'hips', 'ankles', 'back'] as const) expect(ready(advanced, well([area])).jumps).toBeNull();
    expect(ready(advanced, well(['wrists'])).jumps?.rounds.flat()).not.toContain('burpee');
  });

  it('starts beginners easy, adds rounds first and then work', () => {
    const at = (week: number) => { const { work, effort, rounds } = classOf({ level: 'beginner' }, well(), inWeek(week)); return [rounds.length, work, effort]; };
    expect(at(1)).toEqual([2, 20, '5–6']);
    expect(at(3)).toEqual([3, 20, '5–6']);
    expect(at(5)).toEqual([4, 20, '7']);
    expect(at(7)).toEqual([4, 25, '7']);
    expect(at(25)).toEqual([4, 30, '7']);
  });

  it('gives members who have not trained lately the easy weeks first', () => {
    for (const level of ['middle', 'advanced'] as const)
      expect([1, 4].map((week) => { const { work, effort } = classOf({ level, trained_lately: false }, well(), inWeek(week)); return [work, effort]; }), level).toEqual([[20, '5–6'], [20, '5–6']]);
  });

  it('starts the other levels at their own times', () => {
    expect(classOf({}, well(), inWeek(1)).work).toBe(30);
    expect(classOf({}, well(), inWeek(3)).work).toBe(35);
    expect(classOf({}, well(), inWeek(20)).work).toBe(40);
    expect(classOf({ level: 'advanced' }, well(), inWeek(20)).work).toBe(40);
    expect(classOf({ birth_year: 1955, level: 'advanced' }, well(), inWeek(20))).toMatchObject({ work: 20, effort: '5–6' });
  });

  it('goes one step back after two hard HIIT classes, not after hard aerobics', () => {
    const hard: [number, Feeling][] = [[1, 'hard'], [4, 'hard']];
    expect(classOf({}, well(), inWeek(3, ...hard)).work).toBe(30);
    const aerobics = trained('aerobics', ...hard, [14]);
    expect(classOf({}, well(), aerobics).work).toBe(35);
  });

  it('is gentle after a birth', () => {
    // The question covers 12 months, so it does not end with the first weeks.
    for (const week of [1, 8, 30]) {
      const { class: lesson, jumps } = ready({ level: 'advanced' }, { ...well(), recent_birth: true }, inWeek(week));
      expect(lesson.rounds.length).toBeLessThanOrEqual(2);
      expect(lesson.rounds.flat().every((id) => !(moves[id] as Move).notAfterBirth)).toBe(true);
      expect(jumps).toBeNull();
    }
  });

  it('waits for the doctor, a birth or the pain', () => {
    expect(buildHiitProgram(member, { ...well(), pregnancy: true }, trained('hiit')).status).toBe('pregnancy');
    expect(buildHiitProgram(member, { ...well(), needs_doctor: true }, trained('hiit')).status).toBe('doctor');
    expect(buildHiitProgram(member, well(values(soreAreas)), trained('hiit')).status).toBe('pain');
  });

  it('gives neighbouring members different classes, and changes two rows every two weeks', () => {
    const rounds = (member_number: number, week = 1) => classOf({ member_number }, well(), inWeek(week)).rounds;
    const seen = new Set(Array.from({ length: 1000 }, (_, i) => JSON.stringify(rounds(i + 1))));
    expect(seen.size).toBeGreaterThan(900);
    for (let n = 1; n < 100; n++) for (const week of [1, 3, 5, 9]) {
      expect(rounds(n, week + 1)).toEqual(rounds(n, week));
      const [a, b] = [rounds(n, week)[0], rounds(n, week + 2)[0]];
      expect(rows.filter((_, r) => a[r] !== b[r]).length).toBe(2);
    }
  });
});

describe('hiitWeek', () => {
  it('has two HIIT days and fills the others with strength', () => {
    for (const days_per_week of values(fewDayOptions)) for (const week of [1, 2]) {
      const { class: lesson, strength } = ready({ days_per_week }, well(), inWeek(week));
      const plan = hiitWeek(lesson, strength, trainingDays[days_per_week]);
      expect(plan).toHaveLength(days_per_week);
      expect(plan.filter(isHiit)).toHaveLength(HIIT_DAYS);
      expect(plan.every((day) => day.exercises.length > 0)).toBe(true);
    }
    const names = [1, 2].map((week) => ready({}, well(), inWeek(week)).strength[0].name);
    expect(names[0]).not.toBe(names[1]);
  });

  it('saves the same minutes that the class shows', () => {
    const lesson = classOf({ minutes: 45 });
    const saved = hiitPlans(lesson).map((plan) => plan.preset?.seconds ?? 0);
    expect(saved.reduce((a, b) => a + b, 0) / 60 + lesson.parts.coolDown).toBe(lesson.minutes);
  });
});

describe('hiitTimeline', () => {
  it('counts down the last three seconds of each rest, then signals the work', () => {
    const segments = hiitTimeline(classOf());
    let start = 0;
    for (const s of segments) {
      if (s.countdown) expect(soundsBetween(segments, start + s.seconds - 3.5, start + s.seconds + 0.01).map((x) => x.accent)).toEqual(['countdown', 'countdown', 'countdown', 'signal']);
      start += s.seconds;
    }
    expect(segments.filter((s) => s.part === 'intervals' && s.kind === 'exercise')).toHaveLength(16);
  });
});
