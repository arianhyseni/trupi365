import { beforeEach, expect, it, vi } from 'vitest';
import type { SavedWorkout } from '../lib/training';
import type { Measured, WatchSession, WatchWorkout } from '../lib/watch';

/** The two tables, with what the database itself does: the same id is added once, and deleting a workout empties its measurements. */
let db: { workouts: SavedWorkout[]; watch_workouts: WatchWorkout[] };
let failOn: string | null;
const from = (table: 'workouts' | 'watch_workouts') => {
  const rows = db[table] as { id: string }[];
  const answer = <T,>(data: T) => (failOn === table ? { data: null, error: new Error('no internet') } : { data: structuredClone(data), error: null });
  return {
    select: () => ({ gte: () => ({ order: () => ({ overrideTypes: async () => answer(rows) }) }) }),
    upsert: async (row: { id: string }) => {
      const result = answer(null);
      if (!result.error && !rows.some((r) => r.id === row.id)) rows.push(structuredClone(row));
      return result;
    },
    update: (change: object) => ({ eq: async (_: string, id: string) => { Object.assign(rows.find((r) => r.id === id)!, change); return answer(null); } }),
    delete: () => ({
      eq: async (_: string, id: string) => {
        rows.splice(rows.findIndex((r) => r.id === id), 1);
        for (const w of db.watch_workouts) if (w.workout_id === id) Object.assign(w, { workout_id: null, meters: null, steps: null, kcal: null, heart: null });
        return answer(null);
      },
    }),
  };
};
vi.mock('./supabase', () => ({ supabase: { from: (table: 'workouts' | 'watch_workouts') => from(table) } }));
vi.mock('./AuthProvider', () => ({ useAuth: () => ({}) }));
vi.mock('./workouts', () => ({ loadAllRows: async () => structuredClone(db.workouts), workoutsChanged: () => {} }));

const { bringIn, idOf } = await import('./watch');
const deleted = (id: string) => from('workouts').delete().eq('', id);

const MINUTE = 60_000;
const start = new Date(2026, 11, 29, 8, 40).getTime();
const now = start + 60 * MINUTE;
const walk: WatchSession = { record: 'a', type: 'walking', start, end: start + 26 * MINUTE, source: 'zepp' };
const numbers: Measured = { meters: 1750, steps: 2310, kcal: 176, heart: [99, 99] };
const phone = (sessions: WatchSession[], measured = numbers) => ({ readSessions: async () => sessions, measure: async () => measured });
const look = (sessions = [walk], measured = numbers) => bringIn(phone(sessions, measured), 'me', now, now);
const mine = (id: string, minutes: number) => ({ id, name: 'Ecje', performed_on: '2026-12-29', minutes, exercises: [{ id: 'activity-walk', name: 'Ecje', kind: 'clock', perSide: false, sets: [] }] }) as unknown as SavedWorkout;

beforeEach(() => { db = { workouts: [], watch_workouts: [] }; failOn = null; });

it('brings the walk once, with its numbers', async () => {
  expect(await look()).toBe(1);
  expect(await look()).toBe(0);
  expect(db.workouts).toHaveLength(1);
  expect(db.workouts[0]).toMatchObject({ performed_on: '2026-12-29', minutes: 26, exercises: [{ id: 'activity-walk', from: 'watch', sets: [{ seconds: 1560, meters: 1750 }] }] });
  expect(db.watch_workouts).toEqual([expect.objectContaining({ workout_id: db.workouts[0].id, source: 'zepp', ...numbers })]);
});

it('finishes after the internet broke in the middle, without a double', async () => {
  failOn = 'watch_workouts';
  await expect(look()).rejects.toThrow();
  failOn = null;
  db.workouts.push({ ...mine('x', 26), id: await idOf('me', walk), exercises: [{ ...mine('x', 26).exercises[0], from: 'watch' }] });
  expect(await look()).toBe(1);
  expect(db.workouts).toHaveLength(1);
  expect(db.watch_workouts).toHaveLength(1);
});

it('adds the numbers to a walk that the member already wrote down', async () => {
  db.workouts.push(mine('mine', 25));
  expect(await look()).toBe(1);
  expect(db.workouts.map((w) => w.id)).toEqual(['mine']);
  expect(db.watch_workouts[0].workout_id).toBe('mine');
});

it('keeps one of the two when the member writes the walk down later', async () => {
  await look();
  db.workouts.push(mine('mine', 25));
  expect(await look()).toBe(0);
  expect(db.workouts.map((w) => w.id)).toEqual(['mine']);
  expect(db.watch_workouts).toEqual([expect.objectContaining({ workout_id: 'mine', ...numbers })]);
});

it('never brings back a walk that the member deleted', async () => {
  await look();
  await deleted(db.workouts[0].id);
  expect(await look()).toBe(0);
  expect(db.workouts).toEqual([]);
});

it('adds what the watch sends later', async () => {
  await look([walk], { meters: null, steps: 2310, kcal: null, heart: null });
  expect(await look()).toBe(0);
  expect(db.watch_workouts[0]).toMatchObject(numbers);
});
