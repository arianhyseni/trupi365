import { expect, it } from 'vitest';
import { liftsOf, lowestTarget, recentWeights, targetOf, targetRule, trainedWeeks } from './goal';
import type { LoggedExercise, SavedWorkout } from './training';

const today = '2026-12-26';
const health = { pregnancy: false, recent_birth: false };
const body = { height_cm: 168, weight_kg: 74 };

it('lets members aim for a weight only when that is safe', () => {
  expect(targetRule(body, health)).toBe('yes');
  expect(targetRule(body, null)).toBe('yes');
  expect(targetRule(body, { ...health, pregnancy: true })).toBe('no');
  expect(targetRule(body, { ...health, recent_birth: true })).toBe('no');
  expect(targetRule({ height_cm: 168, weight_kg: 55 }, health)).toBe('no');
  expect(targetRule({ height_cm: null, weight_kg: 74 }, health)).toBe('height');
  expect(lowestTarget(168)).toBe(56.5);
});

it('forgets the target while it does not count', () => {
  const member = { ...body, goal: 'weight' as const, target_weight_kg: 69 };
  expect(targetOf(member, health)).toBe(69);
  expect(targetOf({ ...member, goal: 'strength' }, health)).toBe(null);
  expect(targetOf(member, { ...health, pregnancy: true })).toBe(null);
});

it('keeps the weights of the last half year, and always the newest', () => {
  const old = { noted_on: '2025-01-01', kg: 80 };
  const now = { noted_on: '2026-12-01', kg: 74 };
  expect(recentWeights([old, now], today)).toEqual([now]);
  expect(recentWeights([old], today)).toEqual([old]);
});

const exercise = (id: string, kind: LoggedExercise['kind'], sets: LoggedExercise['sets']): LoggedExercise => ({ id, name: id, kind, perSide: false, sets });
const workout = (performed_on: string, ...exercises: LoggedExercise[]): SavedWorkout => ({ id: performed_on, name: 'A', performed_on, minutes: 30, exercises });

it('shows the best set of each week, with the most trained exercise first', () => {
  const lifts = liftsOf([
    // Newest first, as the database gives them. 14 and 16 December are one week.
    workout('2026-12-21', exercise('squat', 'weight', [{ kg: 50, reps: 5 }]), exercise('push', 'reps', [{ reps: 12 }]), exercise('row', 'weight', [{ kg: 30, reps: 12 }])),
    workout('2026-12-16', exercise('squat', 'weight', [{ kg: 30, reps: 15 }])),
    workout('2026-12-14', exercise('squat', 'weight', [{ kg: 45, reps: 5 }, { kg: 47.5, reps: 4 }])),
    workout('2026-12-07', exercise('squat', 'weight', [{ kg: 40, reps: 5 }]), exercise('push', 'reps', [{ reps: 8 }, { reps: 9 }]), exercise('row', 'weight', [{ kg: 30, reps: 8 }]), exercise('plank', 'time', [{ seconds: 30 }]), exercise('aerobics', 'clock', [{ seconds: 1200 }])),
  ], today);
  expect(lifts.map(({ id, measure, points }) => [id, measure, points])).toEqual([
    ['squat', 'kg', [40, 47.5, 50]],
    ['push', 'reps', [9, 12]],
    // The same weight, so the repetitions tell.
    ['row', 'reps', [8, 12]],
  ]);
  expect(lifts[0].from).toBe('2026-12-07');
});

it('counts weeks from the first workout, and never more than planned', () => {
  expect(trainedWeeks([], 3, today)).toEqual([]);
  expect(trainedWeeks(['2026-12-16', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'], 3, today)).toEqual([
    { monday: '2026-12-14', done: 1 },
    { monday: '2026-12-21', done: 3 },
  ]);
  expect(trainedWeeks(['2026-01-05'], 3, today)).toHaveLength(8);
});
