import { describe, expect, it } from 'vitest';
import type { Profile, SavedHealth } from '../account/options';
import { programExercises } from '../data/fitnessProgram';
import { HIIT } from './aerobics';
import { workoutMinutes } from './program';
import { weightChange } from './progress';
import type { SavedWorkout } from './training';
import { comparable, mayDoHiit, travelMinutes, travelWorkout } from './travel';

const today = '2026-12-25';
const member = {
  member_number: 0, birth_year: 1995, trained_lately: true, program_from: '2026-10-01', sport: 'fitness', goal: 'muscle', level: 'middle',
  place: 'gym', equipment: ['dumbbells', 'bench'], days_per_week: 4, minutes: 60,
} as unknown as Profile;
const health = (more: Partial<SavedHealth> = {}) =>
  ({ needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, pregnancy: false, recent_birth: false, sore_areas: [], ...more }) as unknown as SavedHealth;
const workout = (performed_on: string, name: string, exercises: SavedWorkout['exercises'] = []): SavedWorkout =>
  ({ id: performed_on, name, performed_on, minutes: 20, exercises }) as SavedWorkout;
const bench = (day: string) => workout(day, 'Shtytje', [{ id: 'bench', name: 'Bench', kind: 'weight', perSide: false, sets: [{ kg: 50, reps: 10 }] }]);
const travel = (day: string) => workout(day, 'Stërvitje udhëtimi');
const plan = (profile: Profile, minutes: 10 | 20, workouts: SavedWorkout[] = [], state = health()) => {
  const result = travelWorkout(profile, state, { today, workouts }, minutes);
  if (result.status !== 'ready') throw new Error(result.status);
  return result.workout;
};

describe('travelWorkout', () => {
  it('needs no equipment, trains the whole body and fits the time, for every level and age', () => {
    for (const level of ['beginner', 'middle', 'advanced'] as const) for (const birth_year of [1995, 1980, 1955]) for (const minutes of travelMinutes) {
      for (let member_number = 0; member_number < 12; member_number += 1) {
        const made = plan({ ...member, level, birth_year, member_number }, minutes);
        expect(made.items.length).toBeGreaterThanOrEqual(3);
        expect(workoutMinutes(made)).toBeLessThanOrEqual(minutes + 2);
        for (const { id } of made.items) expect(programExercises[id]).not.toHaveProperty('needs');
      }
    }
  });

  it('takes the other workout the next time', () => {
    const ids = (workouts: SavedWorkout[]) => plan(member, 20, workouts).items.map((i) => i.id);
    expect(ids([travel('2026-12-24')])).not.toEqual(ids([]));
  });

  it('respects pain, pregnancy and the doctor', () => {
    for (const { id } of plan(member, 20, [], health({ sore_areas: ['knees'] })).items) expect(programExercises[id]).not.toMatchObject({ avoid: expect.arrayContaining(['knees']) });
    expect(travelWorkout(member, health({ pregnancy: true }), { today, workouts: [] }, 10).status).toBe('pregnancy');
    expect(travelWorkout(member, health({ needs_doctor: true }), { today, workouts: [] }, 10).status).toBe('doctor');
  });
});

describe('weights after travelling', () => {
  const change = (...workouts: SavedWorkout[]) => weightChange({ today, workouts }, 'bench', [8, 12]);

  it('start lighter after two weeks of only travel workouts', () => {
    expect(change(travel('2026-12-20'), travel('2026-12-15'), bench('2026-12-11'))).toMatchObject({ change: 'break', travelled: true });
  });

  it('stay the same after a shorter trip or other training in between', () => {
    expect(change(travel('2026-12-20'), bench('2026-12-12'))?.change).not.toBe('break');
    expect(change(travel('2026-12-20'), workout('2026-12-18', 'Këmbë'), bench('2026-12-08'))?.change).not.toBe('break');
  });
});

it('compares travel results only with results without weights', () => {
  const squat = (day: string, name: string, kg?: number) => workout(day, name, [{ id: 'goblet', name: 'Squat', kind: 'weight', sets: [{ kg, reps: 10 }] }] as SavedWorkout['exercises']);
  const all = [squat('2026-12-20', 'Stërvitje udhëtimi'), squat('2026-12-10', 'Këmbë', 20)];
  const kept = (away: boolean) => comparable(all, away ? 'Stërvitje udhëtimi' : 'Këmbë').filter((w) => w.exercises.length).map((w) => w.performed_on);
  expect(kept(true)).toEqual(['2026-12-20']);
  expect(kept(false)).toEqual(['2026-12-10']);
});

it('leaves 48 hours between two HIIT classes', () => {
  const lesson = (day: string, id: string) => workout(day, 'Orë', [{ id, name: 'Orë', kind: 'time', sets: [{ seconds: 600 }] }] as SavedWorkout['exercises']);
  const may = (...workouts: SavedWorkout[]) => mayDoHiit({ today, workouts });
  expect(may(lesson('2026-12-24', HIIT))).toBe(false);
  expect(may(lesson('2026-12-23', HIIT))).toBe(true);
  expect(may(lesson('2026-12-24', 'aerobics'))).toBe(true);
});
