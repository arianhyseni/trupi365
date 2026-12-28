import { describe, expect, it } from 'vitest';
import { trackedMuscles } from '../data/muscles';
import { readyNames } from '../data/readyWorkouts';
import { buildAerobicsProgram } from './aerobics';
import { buildHiitProgram } from './hiit';
import { draftOf, newDraft, tickSet, toSaved, type LoggedExercise, type SavedWorkout } from './training';
import { muscleLevels, setsPerMuscle, type WorkoutSets } from './volume';
import { classPlans, hiitPlans, type WeekWorkout } from './week';
import { isWeekComplete, litMuscles, nextWorkout, planWeek, savedThisWeek, workedSets } from './weekDone';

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
    const monday = done('2026-12-21', [], 'Legs');
    expect(next([0, 3, 4], [legs, chest, back], [monday])).toMatchObject({ day: 3, lights: ['chest', 'triceps'] });
    expect(next([0, 3, 4], [legs, chest, back], [monday, done(today, [], 'Chest')])).toMatchObject({ day: 4, workout: back });
  });
  it('names only counted muscles that are still dark', () => {
    expect(next([4], [legs], [], ['quadriceps'])).toMatchObject({ lights: ['gluteal', 'calves'], main: ['gluteal', 'quadriceps'] });
  });
  it('skips walking days', () => {
    expect(next([3, 5], [walk, back])?.day).toBe(5);
    expect(next([3], [walk])).toBeNull();
  });
  it('starts again with a dark body when nothing of this week is left', () => {
    expect(next([0, 1], [legs, chest], [done('2026-12-21', [], 'Legs'), done('2026-12-22', [], 'Chest')], ['gluteal', 'quadriceps', 'calves'])).toMatchObject({ day: 0, lights: ['gluteal', 'quadriceps', 'calves'] });
  });
});

describe('the week as it really goes', () => {
  const [mon, tue, wed, thu, fri, sat, sun] = ['21', '22', '23', '24', '25', '26', '27'].map((day) => `2026-12-${day}`);
  const show = (date: string, saved: [string, string][], days = [0, 2, 4], week = [legs, chest, back], from?: string) => {
    const plan = planWeek(days, week, saved.map(([on, name]) => done(on, [], name)), date, from);
    return { week: plan.days.map((day, i) => `${day} ${plan.workouts[i].name}`).join(', '), next: plan.next, complete: plan.complete };
  };
  it('is the plan as long as nothing was missed', () => {
    expect(show(mon, [])).toEqual({ week: '0 Legs, 2 Chest, 4 Back', next: 0, complete: false });
    expect(show(tue, [[mon, 'Legs']])).toEqual({ week: '0 Legs, 2 Chest, 4 Back', next: 2, complete: false });
  });
  it('counts nothing as missed from before the member joined', () => {
    expect(show(sat, [], [1, 3, 5], undefined, sat)).toMatchObject({ week: '5 Legs', next: 5 });
    expect(show(tue, [], undefined, undefined, mon)).toMatchObject({ week: '0 Back, 2 Legs, 4 Chest', next: 2 });
  });
  it('gives a missed workout first', () => {
    expect(show(tue, [])).toMatchObject({ week: '0 Back, 2 Legs, 4 Chest', next: 2 });
    expect(show(sat, [[wed, 'Legs'], [fri, 'Chest']])).toMatchObject({ week: '2 Legs, 4 Chest, 5 Back', next: 5 });
  });
  it('does not offer again what was done on another day', () => {
    expect(show(tue, [[tue, 'Legs']])).toMatchObject({ week: '1 Legs, 2 Chest, 4 Back', next: 2 });
    expect(show(fri, [[tue, 'Legs'], [thu, 'Chest']])).toMatchObject({ week: '1 Legs, 3 Chest, 4 Back', next: 4 });
    expect(show(sat, [[tue, 'Legs'], [thu, 'Chest'], [sat, 'Back']])).toEqual({ week: '1 Legs, 3 Chest, 5 Back', next: null, complete: true });
  });
  it('keeps the order of the plan when a later workout was done first', () => {
    expect(show(tue, [[mon, 'Back']])).toMatchObject({ week: '0 Back, 2 Legs, 4 Chest', next: 2 });
  });
  it('is done when two workouts were done on one day', () => {
    expect(show(wed, [[mon, 'Legs'], [mon, 'Chest'], [wed, 'Back']])).toMatchObject({ next: null, complete: true });
  });
  it('lets a workout for traveling take the place of the next one, but not a ready one', () => {
    expect(show(tue, [[mon, 'Stërvitje udhëtimi']])).toMatchObject({ next: 2, week: '0 Legs, 2 Chest, 4 Back' });
    expect(show(mon, [[mon, readyNames[0]]])).toMatchObject({ next: 0 });
  });
  it('still offers a workout when another one was done twice', () => {
    expect(show(thu, [[mon, 'Legs'], [wed, 'Legs']])).toMatchObject({ week: '0 Legs, 2 Legs, 4 Chest', next: 4 });
  });
  it('keeps walking days, and is complete without them', () => {
    expect(show(wed, [[mon, 'Legs']], [0, 1, 3], [legs, walk, back])).toMatchObject({ week: '0 Legs, 1 Walk, 3 Back', next: 3 });
    expect(show(thu, [[mon, 'Legs'], [thu, 'Back']], [0, 1, 3], [legs, walk, back])).toMatchObject({ next: null, complete: true });
  });
  it('keeps a day of rest between two HIIT classes', () => {
    const hiit = planned('Orë HIIT');
    const real = { ...hiit, exercises: legs.exercises } as WeekWorkout;
    expect(show(wed, [[wed, 'Orë HIIT me kërcime']], [0, 3], [real, real])).toMatchObject({ next: 4 });
    expect(show(sun, [[sat, 'Orë HIIT']], [0, 3], [real, real])).toMatchObject({ next: null, complete: false });
  });
});
