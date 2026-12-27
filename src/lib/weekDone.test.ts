import { describe, expect, it } from 'vitest';
import { trackedMuscles } from '../data/muscles';
import { readyNames } from '../data/readyWorkouts';
import { buildAerobicsProgram } from './aerobics';
import { buildHiitProgram } from './hiit';
import { draftOf, newDraft, tickSet, toSaved, type LoggedExercise, type SavedWorkout } from './training';
import { muscleLevels, setsPerMuscle, type WorkoutSets } from './volume';
import { classPlans, hiitPlans, type WeekWorkout } from './week';
import { isWeekComplete, litMuscles, nextWorkout, savedThisWeek, workedSets } from './weekDone';

const logged = (id: string, sets = 3, change: Partial<LoggedExercise> = {}): LoggedExercise =>
  ({ id, name: id, kind: 'weight', perSide: false, sets: Array.from({ length: sets }, () => ({ reps: 10 })), ...change });
const classPart = (id: string, moves?: string[]) => logged(id, 1, { kind: 'clock', sets: [{ seconds: 600 }], ...(moves && { moves }) });
let n = 0;
const done = (performed_on: string, exercises: LoggedExercise[] = [], name = 'A'): SavedWorkout => ({ id: String(++n), name, performed_on, minutes: 40, exercises });
const lit = (...exercises: LoggedExercise[]) => litMuscles(muscleLevels(exercises.flatMap(workedSets), 12)).sort();

/** Thursday. */
const today = '2026-12-24';

describe('muscles of saved workouts', () => {
  it('counts sets as in the plan: full for main muscles, half for helping ones', () => {
    expect(setsPerMuscle([logged('bridge', 4)].flatMap(workedSets))).toEqual({ gluteal: 4, hamstring: 2 });
  });
  it('takes only this week, from Monday to today', () => {
    const all = ['2026-12-20', '2026-12-21', '2026-12-24', '2026-12-25'].map((date) => done(date));
    expect(savedThisWeek(all, today).map((w) => w.performed_on)).toEqual(['2026-12-21', '2026-12-24']);
  });
  it('lights nothing for an exercise that no longer exists', () => {
    expect(lit(logged('gone'))).toEqual([]);
  });
  it('lights the muscles that the exercises of a HIIT class work, without counting sets', () => {
    expect(lit(classPart('hiit', ['bridge']))).toEqual(['gluteal', 'hamstring']);
    expect(setsPerMuscle(workedSets(classPart('hiit', ['bridge'])))).toEqual({});
    expect(lit(classPart('hiit', []))).toEqual([]);
  });
  it('lights the muscles of the steps and of the floor part of an aerobics class', () => {
    expect(lit(classPart('aerobics'))).toEqual(['calves', 'deltoids', 'gluteal', 'hamstring', 'quadriceps']);
    expect(lit(classPart('aerobics-floor', ['bridge']))).toEqual(['gluteal', 'hamstring']);
  });
  it('knows the usual muscles of a class without exercises', () => {
    for (const id of ['hiit', 'hiit-floor', 'aerobics-floor']) expect(lit(classPart(id)).length, id).toBeGreaterThan(2);
  });
});

describe('exercises of a class', () => {
  const profile = { member_number: 3, birth_year: 1995, trained_lately: true, program_from: '2026-12-01', goal: 'fitness', level: 'middle', place: 'home', equipment: [], days_per_week: 3, minutes: 45, height_cm: 170, weight_kg: 65 } as unknown as Parameters<typeof buildHiitProgram>[0];
  const training = { today, workouts: [] };
  it('are all known, and stay when the class is written down and opened again', () => {
    const hiit = buildHiitProgram(profile, null, training);
    const aerobics = buildAerobicsProgram(profile, null, training);
    if (hiit.status !== 'ready' || aerobics.status !== 'ready') throw new Error('No program');
    for (const plans of [hiitPlans(hiit.class), classPlans(aerobics.class)]) {
      expect(plans).toHaveLength(2);
      const draft = newDraft({ name: 'A', circuit: false, plans }, today);
      const saved = toSaved({ ...draft, exercises: draft.exercises.map((e) => tickSet(e, 0, { seconds: '600' })) }, 40);
      saved.exercises.forEach((e, i) => {
        expect(e.moves).toEqual(plans[i].moves);
        if (e.id !== 'aerobics') expect(workedSets(e)).toHaveLength(e.moves!.length);
      });
      expect(toSaved(draftOf(saved), 40)).toEqual(saved);
    }
  });
});

const planned = (name: string, ...exercises: WorkoutSets[]) => ({ name, circuit: false, intro: [], exercises }) as unknown as WeekWorkout;
const legs = planned('Legs', { sets: 3, main: ['gluteal', 'quadriceps', 'adductors'], helping: ['calves'] });
const chest = planned('Chest', { sets: 3, main: ['chest'], helping: ['triceps'] });
const back = planned('Back', { sets: 3, main: ['upper-back'], helping: ['biceps'] });
const walk = planned('Walk');

describe('a full week', () => {
  const days = ['2026-12-21', '2026-12-22', '2026-12-24'];
  it('needs every planned workout, one a day', () => {
    expect(isWeekComplete([legs, chest, back], days.slice(1).map((d) => done(d)), today)).toBe(false);
    expect(isWeekComplete([legs, chest, back], [days[0], days[0], days[1]].map((d) => done(d)), today)).toBe(false);
    expect(isWeekComplete([legs, chest, back], days.map((d) => done(d)), today)).toBe(true);
  });
  it('does not wait for walking days, and does not count ready workouts or last week', () => {
    expect(isWeekComplete([legs, walk], [done(days[0])], today)).toBe(true);
    expect(isWeekComplete([legs], [done(days[0], [], readyNames[0])], today)).toBe(false);
    expect(isWeekComplete([legs], [done('2026-12-20')], today)).toBe(false);
    expect(isWeekComplete([], [], today)).toBe(false);
  });
});

describe('the next workout', () => {
  const next = (days: number[], week: WeekWorkout[], saved: SavedWorkout[] = [], already: (keyof typeof trackedMuscles)[] = []) => nextWorkout(days, week, saved, today, already);
  it('is today until it is done, then the next planned day', () => {
    expect(next([0, 3, 4], [legs, chest, back])).toMatchObject({ day: 3, lights: ['chest', 'triceps'] });
    expect(next([0, 3, 4], [legs, chest, back], [done(today)])).toMatchObject({ day: 4, workout: back });
  });
  it('names only counted muscles that are still dark', () => {
    expect(next([4], [legs], [], ['quadriceps'])).toMatchObject({ lights: ['gluteal', 'calves'], main: ['gluteal', 'quadriceps'] });
  });
  it('skips walking days', () => {
    expect(next([3, 5], [walk, back])?.day).toBe(5);
    expect(next([3], [walk])).toBeNull();
  });
  it('starts again with a dark body when no day of this week is left', () => {
    expect(next([0, 1], [legs, chest], [], ['gluteal', 'quadriceps', 'calves'])).toMatchObject({ day: 0, lights: ['gluteal', 'quadriceps', 'calves'] });
  });
});
