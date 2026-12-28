import { describe, expect, it } from 'vitest';
import { musclesOf } from '../data/logging';
import { library } from '../data/library';
import { isPull, isPush } from './pushPull';
import { balanceOf, monthOf, periodOf, setsIn, topExercises, weekTotals } from './reports';
import type { LoggedExercise, SavedWorkout } from './training';

const lift = (id: string, kg: number, sets: number): LoggedExercise => ({ id, name: id, kind: 'weight', sets: Array.from({ length: sets }, () => ({ kg, reps: 10 })) }) as LoggedExercise;
let ids = 0;
const workout = (performed_on: string, ...exercises: LoggedExercise[]) => ({ id: `${ids++}`, performed_on, exercises, minutes: 40 }) as unknown as SavedWorkout;

// Monday is 2026-12-28. Newest first, as the history comes.
const history = [
  workout('2026-12-28', lift('a', 50, 2)),
  workout('2026-12-22', lift('a', 40, 3), lift('b', 10, 1)),
  workout('2026-12-08', lift('b', 10, 4)),
];

describe('reports', () => {
  it('adds up the weeks and keeps the empty ones', () => {
    expect(weekTotals(history, '2026-12-28')).toEqual([
      { monday: '2026-12-07', kg: 400, sets: 4 },
      { monday: '2026-12-14', kg: 0, sets: 0 },
      { monday: '2026-12-21', kg: 1300, sets: 4 },
      { monday: '2026-12-28', kg: 1000, sets: 2 },
    ]);
    expect(weekTotals([], '2026-12-28')).toEqual([]);
  });

  it('finds the exercises done most, first by workouts and then by sets', () => {
    expect(topExercises(history, 5).map((e) => [e.id, e.times, e.sets])).toEqual([['a', 2, 5], ['b', 2, 5]]);
    expect(topExercises(history, 1)).toHaveLength(1);
  });

  it('keeps a month to its own days', () => {
    const december = monthOf([workout('2027-01-01', lift('a', 1, 1)), ...history, workout('2026-11-30', lift('a', 1, 1))], '2026-12-01');
    expect(december).toMatchObject({ days: 3, minutes: 120, kg: 2700, sets: 10 });
  });

  it('counts only the weeks since the first workout for an average', () => {
    expect(periodOf(history, 'now', '2026-12-28').workouts).toHaveLength(1);
    expect(periodOf(history, 'last', '2026-12-28').workouts).toHaveLength(1);
    expect(periodOf(history, 'month', '2026-12-28')).toMatchObject({ weeks: 3 });
  });

  it('leaves classes and walks out of the sets', () => {
    expect(setsIn([{ exercises: [{ id: 'x', name: 'x', kind: 'clock', sets: [{ seconds: 1800 }] } as unknown as LoggedExercise] }])).toBe(0);
  });

  it('tells pushing from pulling for every exercise of the library', () => {
    let [push, pull] = [0, 0];
    for (const { id } of library) {
      const main = musclesOf(id)?.main;
      if (!main) continue;
      const [a, b] = [isPush(id, main), isPull(main)];
      if (a) push++;
      if (b) pull++;
      expect(() => balanceOf([workout('2026-12-28', lift(id, 10, 1))])).not.toThrow();
    }
    expect(push).toBeGreaterThan(10);
    expect(pull).toBeGreaterThan(10);
  });

  it('survives an exercise that is no longer in the library', () => {
    expect(balanceOf([workout('2026-12-28', lift('gone', 10, 3))])).toMatchObject({ push: 0, pull: 0 });
  });
});
