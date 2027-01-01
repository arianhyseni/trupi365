import { describe, expect, it } from 'vitest';
import { goals, levels, minuteOptions, soreAreas, type SoreArea } from '../account/options';
import { highSteps, lowSteps, steps } from '../data/aerobicsProgram';
import { programExercises, type ProgramExercise } from '../data/fitnessProgram';
import { fewDayOptions } from '../data/plans';
import { buildAerobicsProgram, timeline, type AerobicsClass } from './aerobics';
import { soundsBetween } from './beat';
import type { Training } from './progress';
import type { Feeling } from './training';
import { aerobicsWeek } from './week';

type Member = Parameters<typeof buildAerobicsProgram>[0];
type Health = Parameters<typeof buildAerobicsProgram>[1];
const values = <T,>(options: readonly { value: T }[]) => options.map((o) => o.value);
const well = (sore_areas: SoreArea[] = []) => ({ needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, pregnancy: false, recent_birth: false, sore_areas });
const member: Member = {
  member_number: 1, birth_year: 1995, trained_lately: true, program_from: '2026-06-01', height_cm: 168, weight_kg: 62,
  goal: 'fitness', level: 'middle', place: 'home', equipment: [], days_per_week: 3, minutes: 30,
};
const today = '2026-12-25';
const before = (days: number) => new Date(Date.UTC(2026, 11, 25 - days)).toISOString().slice(0, 10);
/** Classes on these days before today, newest first. */
const trained = (...classes: [number, Feeling?][]): Training => ({
  today, workouts: classes.map(([days, feeling], i) => ({ id: String(i), name: 'A', performed_on: before(days), minutes: 30, exercises: [], feeling })),
});
const none = trained();
function ready(profile: Partial<Member> = {}, health: Health = well(), training = none) {
  const program = buildAerobicsProgram({ ...member, ...profile }, health, training);
  if (program.status !== 'ready') throw new Error(program.status);
  return program;
}
const classOf = (...args: Parameters<typeof ready>): AerobicsClass => ready(...args).class;
/** A workout every five days from the first one on, so there is no break. */
const steady = (first: number, ...more: [number, Feeling?][]): [number, Feeling?][] =>
  [...more, ...Array.from({ length: Math.floor(first / 5) + 1 }, (_, i): [number] => [first - 5 * i])].filter(([days], i) => days > 0 || i < more.length || first === 0).sort(([a], [b]) => a - b);
const inWeek = (week: number, ...more: [number, Feeling?][]) => trained(...steady((week - 1) * 7, ...more));

describe('buildAerobicsProgram', () => {
  it('fills the minutes of every member, with 4 different steps in each combination', () => {
    let n = 0;
    for (const goal of values(goals)) for (const level of values(levels)) for (const minutes of values(minuteOptions)) for (const birth_year of [1995, 1955])
      for (const sore of [[], ['knees'], values(soreAreas)] as SoreArea[][]) for (const week of [1, 4, 9, 30]) {
        const program = ready({ member_number: ++n, goal, level, minutes, birth_year }, well(sore), inWeek(week));
        for (const lesson of [program.class, program.hiLo]) {
          if (!lesson) continue;
          const all = timeline(lesson);
          const total = all.reduce((sum, s) => sum + s.seconds, 0) / 60;
          expect(Math.abs(total - lesson.minutes), JSON.stringify({ goal, level, minutes, sore, week, total })).toBeLessThan(1.5);
          expect(lesson.minutes).toBeLessThanOrEqual(minutes);
          for (const combination of lesson.combinations) expect(new Set(combination).size).toBe(4);
          for (const { id } of lesson.floor) expect((programExercises[id] as ProgramExercise).avoid.some((area) => sore.includes(area))).toBe(false);
        }
      }
  });

  it('gives only gentle steps with sore knees, and never a jump outside Hi-Lo', () => {
    for (let member_number = 1; member_number < 500; member_number++) for (const week of [1, 7]) {
      const sore = classOf({ member_number, level: 'advanced' }, well(['knees']), inWeek(week));
      expect(sore.combinations.flat().every((id) => steps[id].gentle)).toBe(true);
      expect(classOf({ member_number, level: 'advanced' }, well(), inWeek(week)).combinations.flat().every((id) => id in lowSteps)).toBe(true);
    }
  });

  it('offers Hi-Lo only to advanced members who may jump', () => {
    const hiLo = (profile: Partial<Member>, health?: Health) => ready({ level: 'advanced', ...profile }, health).hiLo;
    const lesson = hiLo({})!;
    expect(lesson.speed).toBe(140);
    for (const combination of lesson.combinations) expect(combination.filter((id) => id in highSteps).length).toBe(2);
    expect(hiLo({ level: 'middle' })).toBeNull();
    expect(hiLo({ birth_year: 1955 })).toBeNull();
    expect(hiLo({ birth_year: null })).toBeNull();
    expect(hiLo({ weight_kg: 90 })).toBeNull();
    expect(hiLo({ trained_lately: false })).toBeNull();
    for (const area of ['knees', 'hips', 'ankles', 'back'] as const) expect(hiLo({}, well([area]))).toBeNull();
    expect(hiLo({}, { ...well(), needs_doctor: true, doctor_agreed: true })).toBeNull();
  });

  it('gives every member another combination until all are used', () => {
    const first = (count: number, sore: SoreArea[] = []) =>
      new Set(Array.from({ length: count }, (_, i) => classOf({ member_number: i + 1, level: 'beginner' }, well(sore)).combinations[0].join())).size;
    expect(first(11_880)).toBe(11_880);
    expect(first(840, ['knees'])).toBe(840);
  });

  it('keeps two steps of the combination every two weeks', () => {
    const at = (week: number) => classOf({}, well(), inWeek(week)).combinations[0];
    expect(at(2)).toEqual(at(1));
    for (const week of [3, 5, 7, 9]) expect(at(week).filter((id, i) => at(week - 2)[i] === id).length).toBe(2);
  });

  it('gives beginners more minutes first, then bigger steps, then speed', () => {
    const at = (week: number, minutes: Member['minutes'] = 30) => classOf({ level: 'beginner', minutes }, well(), inWeek(week));
    expect([1, 3, 5, 7, 9, 11, 30].map((w) => at(w).minutes)).toEqual([20, 25, 30, 30, 30, 30, 30]);
    expect([1, 5, 7, 9].map((w) => at(w).bigger)).toEqual([false, false, true, true]);
    expect([1, 7, 9, 11, 30].map((w) => at(w).speed)).toEqual([120, 120, 122, 124, 125]);
    expect(at(1, 10).minutes).toBe(10);
    expect(at(30, 45).minutes).toBe(45);
    expect(classOf({ level: 'advanced' }, well(), inWeek(29)).speed).toBe(140);
    expect(classOf({ birth_year: 1955 }).speed).toBe(110);
  });

  it('goes back one step after two hard classes in a row', () => {
    const beginner = { level: 'beginner' } as const;
    expect(classOf(beginner, well(), trained([1, 'hard'], [3, 'hard'], [14])).minutes).toBe(20);
    expect(classOf(beginner, well(), trained([1, 'hard'], [2, 'right'], [3, 'hard'], [14])).minutes).toBe(25);
    expect(classOf(beginner, well(), trained([1, 'hard'], [2, 'hard'])).minutes).toBe(15);
  });

  it('gives more aerobics to members who want to lose weight', () => {
    expect(classOf({ minutes: 45 }).parts).toEqual({ warmUp: 5, aerobics: 22, floor: 12, coolDown: 6 });
    expect(classOf({ minutes: 45, goal: 'weight' }).parts).toEqual({ warmUp: 5, aerobics: 28, floor: 6, coolDown: 6 });
  });

  it('starts gently after a birth, and only when a doctor agrees', () => {
    const birth = { ...well(), needs_doctor: true, recent_birth: true };
    expect(buildAerobicsProgram(member, birth, none).status).toBe('doctor');
    expect(buildAerobicsProgram(member, { ...well(), needs_doctor: true, pregnancy: true }, none).status).toBe('pregnancy');
    const lesson = classOf({ minutes: 45, level: 'advanced' }, { ...birth, doctor_agreed: true, doctor_agreed_on: before(20) }, inWeek(3));
    expect(lesson.minutes).toBe(20);
    expect(lesson.combinations.flat().every((id) => steps[id].gentle)).toBe(true);
    expect(lesson.floor.some(({ id }) => id === 'sidePlank')).toBe(false);
  });

  it('has three classes and a walk in a week of four days', () => {
    for (const days of values(fewDayOptions)) {
      const week = aerobicsWeek(classOf(), days);
      expect(week.length).toBe(days);
      expect(week.filter((w) => w.exercises.length === 0).length).toBe(days === 4 ? 1 : 0);
    }
  });
});

it('plays one sound for each beat, wherever the class is joined', () => {
  const segments = timeline(classOf());
  const total = segments.reduce((sum, s) => sum + s.seconds, 0);
  const whole = soundsBetween(segments, 0, total);
  const pieces = [];
  for (let at = 0; at < total; at += 0.37) pieces.push(...soundsBetween(segments, at, Math.min(total, at + 0.37)));
  expect(pieces.length).toBe(whole.length);
  expect(whole.filter((s) => s.at < 32 * 0.5).map((s) => s.accent).slice(0, 9)).toEqual(['first', ...Array(7).fill('beat'), 'first']);
});
