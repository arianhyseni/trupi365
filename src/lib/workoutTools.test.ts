import { afterEach, describe, expect, it } from 'vitest';
import { activities, activityOf } from '../data/activities';
import { isExtra } from '../data/plans';
import { library } from '../data/library';
import { platesFor } from './plates';
import { weightChange } from './progress';
import { restSeconds } from './restChoice';
import { toggleSuperset, withoutLonely } from './superset';
import {
  doneSets, draftExercise, draftOf, inUnit, isClass, newDraft, nextExercise, nextInSuperset, openSet, openSets, restAfter, setText, shownSet, tickSet, toSaved, withSet, withWarmUps,
  type Draft, type ExercisePlan, type SavedWorkout,
} from './training';
import { keepUnit, toKg, toShown, weightText } from './units';
import { asDraftSets, lightSetFor, lightSetWaits, moveLightSet, warmUpFor, withLightSet, withoutLightSet } from './warmUp';
import { changedWeight } from './weights';

const plan = (change: Partial<ExercisePlan> = {}): ExercisePlan => ({
  id: 'bench', name: 'Bench', kind: 'weight', optionalWeight: false, perSide: false, target: '8–10', preset: {}, rest: 90, sets: 3, ...change,
});
const draft = (...plans: ExercisePlan[]): Draft => newDraft({ name: 'A', circuit: false, plans }, '2026-12-28');
const tick = (d: Draft, at: number): Draft => ({ ...d, exercises: d.exercises.map((e, i) => (i === at ? tickSet(e, openSet(e), { kg: '40', reps: '8' }) : e)) });

afterEach(() => keepUnit('kg'));

describe('warm-ups', () => {
  it('go up to the working weight and start with the empty bar', () => {
    expect(warmUpFor('bench', 100)).toEqual([{ weight: 20, reps: 10 }, { weight: 40, reps: 8 }, { weight: 60, reps: 5 }, { weight: 80, reps: 3 }]);
    expect(warmUpFor('bench', 60)).toEqual([{ weight: 20, reps: 10 }, { weight: 35, reps: 5 }, { weight: 47.5, reps: 3 }]);
    expect(warmUpFor('bench', 20)).toEqual([]);
    expect(warmUpFor('gobletSquat', 10).map((s) => s.weight)).toEqual([4, 6, 8]);
  });
  it('stand first, never count and come back when the workout is opened again', () => {
    let exercise = withWarmUps(draftExercise(plan()), asDraftSets(warmUpFor('bench', 100)));
    expect(exercise.sets).toHaveLength(7);
    expect(openSet(exercise)).toBe(0);
    exercise = tickSet(exercise, 3, shownSet(exercise, 3));
    exercise = tickSet(exercise, 4, { kg: '100', reps: '8' });
    expect(doneSets(exercise)).toBe(1);
    // The other warm-ups are skipped once the real sets have begun.
    expect(openSet(exercise)).toBe(5);
    const workout = toSaved({ ...draft(plan()), exercises: [exercise] }, 30);
    expect(workout.exercises[0]).toMatchObject({ warmUps: [{ kg: 80, reps: 3 }], sets: [{ kg: 100, reps: 8 }] });
    expect(toSaved(draftOf(workout), 30)).toEqual(workout);
  });
  it("don't move last time's results to another set", () => {
    const last = [{ kg: 60, reps: 10 }, { kg: 65, reps: 8 }];
    const exercise = withWarmUps(draftExercise(plan()), asDraftSets([{ weight: 20, reps: 10 }]));
    expect([1, 2, 3].map((i) => shownSet(exercise, i, last).kg)).toEqual(['60', '65', '65']);
  });
  it('alone are not a workout', () => {
    const d = draft(plan());
    const exercise = tickSet(withWarmUps(d.exercises[0], asDraftSets([{ weight: 20, reps: 10 }])), 0, { kg: '20', reps: '10' });
    expect(toSaved({ ...d, exercises: [exercise] }, 5).exercises).toEqual([]);
  });
});

describe('the light set', () => {
  const pushUp = () => plan({ id: 'pushUp', kind: 'reps' });
  const waits = (d: Draft) => d.exercises.map(lightSetWaits);
  it('uses the first warm-up step with more repetitions than the plan', () => {
    const of = (id: string, range: [number, number], kg: number | null) => lightSetFor({ id, range, target: '' }, kg);
    expect(of('bench', [5, 6], 100)).toEqual({ weight: 20, reps: 10 });
    expect(of('gobletSquat', [8, 12], 20)).toEqual({ weight: 8, reps: 15 });
    expect(of('gobletSquat', [12, 15], 20)).toEqual({ weight: 8, reps: 15 });
    // The empty bar is not light next to this weight, so it keeps its own repetitions.
    expect(of('bench', [8, 12], 25)).toEqual({ weight: 20, reps: 10 });
    expect(of('bench', [8, 12], 20)).toBeNull();
    expect(of('bench', [8, 12], null)).toEqual({ reps: 15 });
  });
  it('comes once, before the first exercise that needs a weight, and never in rounds', () => {
    expect(waits(withLightSet(draft(pushUp(), plan({ id: 'pullUp', optionalWeight: true }), plan(), plan({ id: 'rdl' }))))).toEqual([false, false, true, false]);
    expect(waits(withLightSet({ ...draft(plan()), circuit: true }))).toEqual([false]);
    expect(waits(withLightSet(draft(plan({ circuit: { roundRest: 60 } }))))).toEqual([false]);
  });
  it('can be skipped, and gives way to the full warm-up', () => {
    const [exercise] = withLightSet(draft(plan())).exercises;
    expect(exercise.sets).toHaveLength(4);
    expect(withoutLightSet(exercise).sets).toHaveLength(3);
    expect(withWarmUps(exercise, asDraftSets(warmUpFor('bench', 100))).sets.filter((s) => s.light)).toEqual([]);
  });
  it('moves when its exercise is swapped or taken out, but does not come back after a skip', () => {
    const before = withLightSet(draft(plan(), plan({ id: 'rdl' })));
    expect(waits(moveLightSet(before, { ...before, exercises: before.exercises.slice(1) }))).toEqual([true]);
    const skipped = { ...before, exercises: before.exercises.map(withoutLightSet) };
    expect(waits(moveLightSet(skipped, { ...skipped, exercises: skipped.exercises.slice(1) }))).toEqual([false]);
  });
});

describe('kinds of sets', () => {
  it('are saved with the effort', () => {
    let { exercise } = withSet(draftExercise(plan()), 0, { type: 'failure', rpe: 10 });
    exercise = tickSet(exercise, 0, { kg: '40', reps: '12' });
    expect(toSaved({ ...draft(plan()), exercises: [exercise] }, 5).exercises[0].sets).toEqual([{ kg: 40, reps: 12, type: 'failure', rpe: 10 }]);
  });
  it('a set that becomes a warm-up moves to the front, and one always counts', () => {
    const { exercise, index } = withSet(draftExercise(plan()), 2, { type: 'warmup' });
    expect(index).toBe(0);
    expect(exercise.sets.map((s) => s.type)).toEqual(['warmup', undefined, undefined]);
    expect(withSet(draftExercise(plan({ sets: 1 })), 0, { type: 'warmup' }).exercise.sets).toHaveLength(2);
  });
  it('the weight of a drop set is only for that set', () => {
    const { exercise } = withSet(draftExercise(plan()), 1, { type: 'drop' });
    exercise.sets[0] = { kg: '50', reps: '8', done: true };
    exercise.sets[1] = { ...exercise.sets[1], kg: '35', reps: '8', done: true };
    expect(shownSet(exercise, 2).kg).toBe('50');
    expect(restAfter({ ...draft(plan()), exercises: [{ ...exercise, sets: exercise.sets.map((s, i) => ({ ...s, done: i === 0 })) }] }, 0, 0)).toBe(0);
  });
  it('a drop set does not lower the next weight', () => {
    const workout = (id: string, performed_on: string): SavedWorkout => ({
      id, name: 'A', performed_on, minutes: 30, feeling: 'right',
      exercises: [{ id: 'bench', name: 'Bench', kind: 'weight', perSide: false, sets: [{ kg: 60, reps: 10 }, { kg: 60, reps: 10 }, { kg: 40, reps: 6, type: 'drop' }] }],
    });
    expect(weightChange({ today: '2026-12-28', workouts: [workout('b', '2026-12-26'), workout('a', '2026-12-23')] }, 'bench', [8, 10])).toEqual({ kg: 60, change: 'up' });
  });
});

describe('supersets', () => {
  const three = () => draft(plan({ id: 'a', superset: 1 }), plan({ id: 'b', superset: 1 }), plan({ id: 'c' }));
  it('go from one exercise to the other, and rest after both', () => {
    let d = tick(three(), 0);
    expect([nextInSuperset(d, 0), restAfter(d, 0, 0)]).toEqual([1, 0]);
    d = tick(d, 1);
    expect([nextInSuperset(d, 1), restAfter(d, 1, 0)]).toEqual([0, 90]);
    for (const at of [0, 1, 0, 1]) d = tick(d, at);
    expect(nextInSuperset(d, 1)).toBeNull();
    expect(nextExercise(d, 1)).toBe(2);
    expect(openSets(d)).toBe(3);
  });
  it('finish the exercise with more sets alone', () => {
    let d = draft(plan({ id: 'a', superset: 1, sets: 2 }), plan({ id: 'b', superset: 1, sets: 1 }));
    d = tick(tick(d, 0), 1);
    expect([nextInSuperset(d, 1), restAfter(d, 1, 0)]).toEqual([0, 90]);
    d = tick(d, 0);
    expect(nextInSuperset(d, 0)).toBeNull();
  });
  it('are put together and taken apart', () => {
    const all: { id: string; superset?: number }[] = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    const two = toggleSuperset(all, 'a', 'c');
    expect(two).toEqual([{ id: 'a', superset: 1 }, { id: 'b' }, { id: 'c', superset: 1 }]);
    expect(toggleSuperset(two, 'a', 'b').every((e) => e.superset === 1)).toBe(true);
    expect(toggleSuperset(two, 'c', 'a')).toEqual(all);
    expect(withoutLonely([{ id: 'a', superset: 4 }])).toEqual([{ id: 'a' }]);
  });
});

describe('plates', () => {
  it('load each side from heavy to light', () => {
    expect(platesFor(100, 20, 'kg')).toEqual({ side: [25, 15], left: 0 });
    expect(platesFor(62.5, 20, 'kg')).toEqual({ side: [20, 1.25], left: 0 });
    expect(platesFor(61, 20, 'kg')).toEqual({ side: [20], left: 1 });
    expect(platesFor(20, 20, 'kg')).toEqual({ side: [], left: 0 });
    expect(platesFor(15, 20, 'kg')).toBeNull();
    expect(platesFor(225, 45, 'lb')).toEqual({ side: [45, 45], left: 0 });
  });
});

describe('pounds', () => {
  it('give back the number that was typed', () => {
    for (let lb = 2.5; lb <= 700; lb += 2.5) expect(toShown(toKg(lb, 'lb'), 'lb')).toBe(lb);
  });
  it('are saved as kilograms', () => {
    keepUnit('lb');
    const d = draft(plan({ sets: 1 }));
    const workout = toSaved({ ...d, exercises: [tickSet(d.exercises[0], 0, { kg: '100', reps: '8' })] }, 5);
    expect(workout.exercises[0].sets).toEqual([{ kg: 45.36, reps: 8 }]);
    expect(setText('weight', workout.exercises[0].sets[0])).toBe('100\u00a0lb × 8');
    expect(draftOf(workout).exercises[0].sets[0].kg).toBe('100');
    expect(toSaved(draftOf(workout), 5)).toEqual(workout);
  });
  it('change the typed weights of an open workout', () => {
    const d = draft(plan({ sets: 1 }));
    d.exercises[0].sets[0].kg = '20';
    expect(inUnit(d, 'kg', 'lb').exercises[0].sets[0].kg).toBe('44');
  });
  it('propose weights that exist', () => {
    keepUnit('lb');
    expect(weightText(changedWeight('bench', toKg(135), 'up', false)!)).toBe('140\u00a0lb');
    expect(weightText(changedWeight('bench', toKg(135), 'break', false)!)).toBe('105\u00a0lb');
  });
});

describe('rest', () => {
  it('follows the plan until the member chooses', () => {
    expect(restSeconds(90, 'plan', false)).toBe(90);
    expect(restSeconds(90, 120, false)).toBe(120);
    expect(restSeconds(90, 0, false)).toBe(0);
    // No pause stays no pause, and the pauses of a round belong to the training.
    expect(restSeconds(0, 120, false)).toBe(0);
    expect(restSeconds(15, 120, true)).toBe(15);
  });
});

describe('activities', () => {
  it('have a picture, come on top of the week and are no class', () => {
    // Front crawl is hidden in the library, and Still.tsx has a picture for it.
    const known = new Set([...library.map((e) => e.id), 'free']);
    for (const { id, name, like } of activities) {
      expect(known, like).toContain(like);
      expect(isExtra(name)).toBe(true);
      expect(activityOf(id)?.name).toBe(name);
      expect(isClass({ exercises: [{ id, name, kind: 'clock', perSide: false, sets: [{ seconds: 1800 }] }] })).toBe(false);
    }
    expect(setText('clock', { seconds: 1800, meters: 5200 })).toBe('5,2\u00a0km, 30:00');
  });
  it('do not hide a break from weights', () => {
    const lift: SavedWorkout = { id: 'a', name: 'A', performed_on: '2026-12-01', minutes: 30, exercises: [{ id: 'bench', name: 'Bench', kind: 'weight', perSide: false, sets: [{ kg: 60, reps: 9 }] }] };
    const walk = (day: string): SavedWorkout => ({ id: day, name: 'Ecje', performed_on: day, minutes: 30, exercises: [] });
    expect(weightChange({ today: '2026-12-28', workouts: [walk('2026-12-20'), walk('2026-12-10'), lift] }, 'bench', [8, 10])).toEqual({ kg: 60, change: 'break' });
  });
});
