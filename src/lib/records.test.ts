import { expect, it } from 'vitest';
import { bestMax, exerciseHistories, kgOf, newRecord, recordsIn, totalKg } from './records';
import type { LoggedExercise, LoggedSet, SavedWorkout } from './training';

const exercise = (id: string, kind: LoggedExercise['kind'], sets: LoggedSet[], perSide = false): LoggedExercise => ({ id, name: id, kind, perSide, sets });
const workout = (id: string, performed_on: string, ...exercises: LoggedExercise[]): SavedWorkout => ({ id, name: 'A', performed_on, minutes: 30, exercises });
const squat = { id: 'squat', kind: 'weight' as const };
const past = [workout('w1', '2026-12-01', exercise('squat', 'weight', [{ kg: 40, reps: 12 }, { kg: 50, reps: 8 }]))];

it('finds a heavier weight and more repetitions with the same weight or more', () => {
  expect(newRecord(past, squat, [], { kg: 52.5, reps: 5 })).toEqual({ kind: 'kg', set: { kg: 52.5, reps: 5 }, before: 50 });
  expect(newRecord(past, squat, [], { kg: 50, reps: 9 })).toMatchObject({ kind: 'reps', before: 8 });
  expect(newRecord(past, squat, [], { kg: 40, reps: 12 })).toBeNull();
  // Lighter and fewer than a heavier set.
  expect(newRecord(past, squat, [], { kg: 45, reps: 8 })).toBeNull();
});

it('says each record once', () => {
  expect(newRecord(past, squat, [{ kg: 50, reps: 9 }], { kg: 50, reps: 9 })).toBeNull();
  expect(newRecord(past, squat, [{ kg: 50, reps: 9 }], { kg: 50, reps: 10 })).toMatchObject({ kind: 'reps', before: 9 });
});

it('needs an earlier workout with the exercise', () => {
  expect(newRecord([], squat, [], { kg: 60, reps: 5 })).toBeNull();
  expect(newRecord(past, { id: 'bench', kind: 'weight' }, [], { kg: 60, reps: 5 })).toBeNull();
});

it('counts repetitions and seconds at home, but never the time of a class', () => {
  const home = [workout('w1', '2026-12-01', exercise('pushUp', 'reps', [{ reps: 10 }]), exercise('plank', 'time', [{ seconds: 30 }]), exercise('hiit', 'clock', [{ seconds: 600 }]))];
  expect(newRecord(home, { id: 'pushUp', kind: 'reps' }, [], { reps: 11 })).toMatchObject({ kind: 'reps', before: 10 });
  expect(newRecord(home, { id: 'plank', kind: 'time' }, [], { seconds: 45 })).toMatchObject({ kind: 'seconds', before: 30 });
  expect(newRecord(home, { id: 'hiit', kind: 'clock' }, [], { seconds: 900 })).toBeNull();
});

it('gives a workout one record for each exercise, compared with the workouts before it', () => {
  const now = workout('w2', '2026-12-03', exercise('squat', 'weight', [{ kg: 52.5, reps: 8 }, { kg: 55, reps: 6 }, { kg: 40, reps: 15 }]));
  const later = workout('w3', '2026-12-05', exercise('squat', 'weight', [{ kg: 80, reps: 5 }]));
  expect(recordsIn(now, [later, now, ...past])).toEqual([{ id: 'squat', name: 'squat', kind: 'kg', set: { kg: 55, reps: 6 }, before: 50 }]);
  expect(recordsIn(past[0], past)).toEqual([]);
});

it('adds up the kilograms, twice for each side', () => {
  expect(kgOf(exercise('lunge', 'weight', [{ kg: 10, reps: 10 }], true))).toBe(200);
  expect(totalKg(past)).toBe(880);
  expect(totalKg([workout('w', '2026-12-01', exercise('pushUp', 'reps', [{ reps: 10 }]))])).toBe(0);
});

it('estimates the maximum only from sets that say something about it', () => {
  expect(bestMax([{ kg: 60, reps: 10 }, { kg: 70, reps: 1 }])).toBe(80);
  expect(bestMax([{ kg: 20, reps: 30 }, { reps: 10 }])).toBeNull();
});

it('keeps the day a best was reached for the first time', () => {
  const again = workout('w2', '2026-12-08', exercise('squat', 'weight', [{ kg: 50, reps: 8 }]));
  const [history] = exerciseHistories([again, ...past]);
  expect(history.sessions.map((s) => s.date)).toEqual(['2026-12-08', '2026-12-01']);
  expect(history.best.kg).toMatchObject({ value: 50, date: '2026-12-01' });
  expect(history.best.reps).toBeUndefined();
});
