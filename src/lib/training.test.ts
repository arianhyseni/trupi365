import { describe, expect, it } from 'vitest';
import { exercises, type ExerciseId } from '../data/exercises';
import { figures } from '../data/figures';
import { stretchMoves, warmUpMoves, type GuideMove } from '../data/warmUpCoolDown';
import { programExercises } from '../data/fitnessProgram';
import { library } from '../data/library';
import { libraryId, musclesOf, programIdOf } from '../data/logging';
import { trainedDays, weekStreak } from './streak';
import {
  draftExercise, draftOf, lastTime, newDraft, nextExercise, parseField, readSet, setText, shownSet, tickSet, toSaved, typeClock,
  type ExercisePlan, type SavedWorkout,
} from './training';
import { samplePlan } from './week';

const plan = (change: Partial<ExercisePlan> = {}): ExercisePlan => ({
  id: 'rdl', name: 'RDL', kind: 'weight', optionalWeight: false, perSide: false, target: '8–10', preset: {}, rest: 60, sets: 3, ...change,
});
const saved = (id: string, performed_on: string, kg: number): SavedWorkout => ({
  id, name: 'A', performed_on, minutes: 30, exercises: [{ id: 'rdl', name: 'RDL', kind: 'weight', perSide: false, sets: [{ kg, reps: 10 }, { kg, reps: 9 }] }],
});

describe('typed results', () => {
  it('reads Albanian decimals and refuses what is not a result', () => {
    expect(parseField('weight', 'kg', '12,5')).toBe(12.5);
    expect(parseField('weight', 'kg', '12.5')).toBe(12.5);
    for (const text of ['', '0', '-5', 'dhjetë', '10,', '1000']) expect(parseField('weight', 'kg', text)).toBeNull();
    expect(parseField('reps', 'reps', '8,5')).toBeNull();
  });
  it('reads swim times', () => {
    expect(typeClock('212')).toBe('2:12');
    expect(typeClock('2:1')).toBe('21');
    expect(parseField('distance', 'seconds', '2:12')).toBe(132);
    expect(parseField('distance', 'seconds', '45')).toBe(45);
    expect(parseField('distance', 'seconds', '2:75')).toBeNull();
  });
  it('needs a weight, unless the exercise works without one', () => {
    expect(readSet(plan(), { kg: '', reps: '10' })).toEqual({ missing: 'kg' });
    expect(readSet(plan({ optionalWeight: true }), { kg: '', reps: '10' })).toEqual({ set: { reps: 10 } });
    expect(setText('weight', { reps: 10 })).toBe('10');
  });
});

describe('fields of a set', () => {
  const last = [{ kg: 12, reps: 10 }, { kg: 14, reps: 8 }];
  it("starts from last time's result for the same set, and repeats the last one for extra sets", () => {
    const exercise = draftExercise(plan());
    expect([0, 1, 2].map((i) => shownSet(exercise, i, last))).toEqual([{ kg: '12', reps: '10' }, { kg: '14', reps: '8' }, { kg: '14', reps: '8' }]);
  });
  it('carries a new weight down, but not when the weight stays as it was', () => {
    const exercise = draftExercise(plan());
    exercise.sets[0] = { kg: '16', reps: '10', done: true };
    expect(shownSet(exercise, 1, last)).toEqual({ kg: '16', reps: '8' });
    exercise.sets[0] = { kg: '12', reps: '10', done: true };
    expect(shownSet(exercise, 1, last)).toEqual({ kg: '14', reps: '8' });
  });
  it('follows the set above the first time, and the plan when it gives one number', () => {
    const exercise = draftExercise(plan());
    expect(shownSet(exercise, 0)).toEqual({ kg: '', reps: '' });
    exercise.sets[0] = { kg: '10', reps: '9', done: true };
    expect(shownSet(exercise, 2)).toEqual({ kg: '10', reps: '9' });
    expect(shownSet(draftExercise(plan({ kind: 'time', preset: { seconds: 30 } })), 0)).toEqual({ seconds: '30' });
  });
  it('keeps a field empty after someone clears it', () => {
    const exercise = draftExercise(plan());
    exercise.sets[0] = { kg: '', done: false };
    expect(shownSet(exercise, 0, last).kg).toBe('');
  });
});

describe('workouts', () => {
  it('saves the numbers on the screen for sets that nobody changed', () => {
    const draft = newDraft({ name: 'A', circuit: false, plans: [plan()] }, '2026-12-24');
    let [exercise] = draft.exercises;
    exercise = tickSet(exercise, 0, { kg: '40', reps: '8' });
    for (const row of [1, 2]) exercise = tickSet(exercise, row, shownSet(exercise, row));
    expect(toSaved({ ...draft, exercises: [exercise] }, 30).exercises[0].sets).toEqual(Array(3).fill({ kg: 40, reps: 8 }));
  });
  it('saves only ticked sets, and opens again the same', () => {
    const draft = newDraft({ name: 'A', circuit: false, plans: [plan(), plan({ id: 'plank', kind: 'time' })] }, '2026-12-24');
    draft.exercises[0].sets[1] = { kg: '12,5', reps: '10', done: true };
    draft.exercises[0].sets[2] = { kg: '12,5', reps: '9', done: false };
    const workout = toSaved(draft, 30);
    expect(workout.exercises).toEqual([{ id: 'rdl', name: 'RDL', kind: 'weight', perSide: false, sets: [{ kg: 12.5, reps: 10 }] }]);
    expect(toSaved(draftOf(workout), 30)).toEqual(workout);
  });
  it('finds the last result before a workout, never a later one', () => {
    const history = [saved('c', '2026-12-24', 16), saved('b', '2026-12-22', 14), saved('a', '2026-12-20', 12)];
    expect(lastTime(history, { id: 'new', date: '2026-12-24' }, 'rdl')?.[0].kg).toBe(16);
    expect(lastTime(history, { id: 'new', date: '2026-12-21' }, 'rdl')?.[0].kg).toBe(12);
    expect(lastTime(history, { id: 'b', date: '2026-12-22' }, 'rdl')?.[0].kg).toBe(12);
    expect(lastTime(history, { id: 'a', date: '2026-12-20' }, 'rdl')).toBeUndefined();
    expect(lastTime(history, { id: 'new', date: '2026-12-24' }, 'plank')).toBeUndefined();
  });
  it('goes on to the next exercise, and round by round in a circuit', () => {
    const draft = newDraft({ name: 'A', circuit: true, plans: ['a', 'b', 'c'].map((id) => plan({ id, sets: 2 })) }, '2026-12-24');
    const tick = (i: number, set: number) => { draft.exercises[i].sets[set] = { kg: '5', reps: '5', done: true }; };
    tick(0, 0);
    expect(nextExercise(draft, 0)).toBe(1);
    tick(2, 0);
    expect(nextExercise(draft, 2)).toBe(1);
    tick(1, 0); tick(0, 1); tick(1, 1);
    expect(nextExercise(draft, 1)).toBe(2);
    tick(2, 1);
    expect(nextExercise(draft, 2)).toBeNull();
  });
});

describe('exercises to write down', () => {
  const ids = Object.keys(exercises) as ExerciseId[];
  it('reads every dose of the sample week', () => {
    expect(samplePlan('lunge')).toMatchObject({ id: 'lunge', kind: 'weight', optionalWeight: true, perSide: true, target: '8', sets: 3, preset: { reps: 8 } });
    expect(samplePlan('push')).toMatchObject({ id: 'pushUp', kind: 'reps', target: '8–12', preset: {} });
    expect(samplePlan('incline').kind).toBe('weight');
    expect(samplePlan('free')).toMatchObject({ kind: 'distance', sets: 8, target: '50 m', preset: { meters: 50 } });
    expect(samplePlan('easy')).toMatchObject({ sets: 1, preset: { meters: 200 } });
    for (const id of ids) expect(musclesOf(samplePlan(id).id)).toBeDefined();
  });
  it('never uses one id for two different exercises', () => {
    for (const id of ids) if (!programIdOf(id)) expect(programExercises).not.toHaveProperty(libraryId(id));
  });
  it('has figures only for exercises that exist, and for the warm-up and the stretches', () => {
    const guide: Record<string, GuideMove> = { ...warmUpMoves, ...stretchMoves };
    const known = new Set([...library.map((e) => e.id), ...Object.keys(guide), ...Object.values(guide).flatMap((m) => m.secondFigure ?? [])]);
    for (const id of Object.keys(figures)) expect(known, id).toContain(id);
  });
  it('has a figure, with its pictures, for every exercise of the program and every stretch', () => {
    for (const id of [...Object.keys(programExercises), ...Object.keys(stretchMoves)]) {
      expect(figures[id], id).toBeDefined();
      expect(figures[id]!.sheet, id).toBeTruthy();
      expect(figures[id]!.still, id).toBeTruthy();
    }
  });
});

describe('weeks in a row', () => {
  // 24/12/2026 is a Thursday.
  const today = '2026-12-24';
  it('does not break while this week is still going', () => {
    const before = ['2026-12-14', '2026-12-16', '2026-12-07', '2026-12-13'];
    expect(weekStreak(before, 2, today)).toBe(2);
    expect(weekStreak([...before, '2026-12-21', '2026-12-24'], 2, today)).toBe(3);
  });
  it('stops at a week with a missed day', () => {
    expect(weekStreak(['2026-12-14', '2026-12-07', '2026-12-08'], 2, today)).toBe(0);
    expect(weekStreak([], 2, today)).toBe(0);
  });
  it('counts a day once', () => expect(trainedDays(['2026-12-21', '2026-12-21', '2026-12-27', '2026-12-28'], '2026-12-21')).toBe(2));
});
