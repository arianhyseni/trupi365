import { expect, it } from 'vitest';
import { WATCH_TRAINING } from '../data/activities';
import type { SavedWorkout } from './training';
import { activityFor, amountIn, averageHeart, hasMore, heartByMinute, newSessions, speedOf, together, whole, writtenDown, writtenLater, zoneLimits, zoneMinutes, type WatchSession, type WatchWorkout } from './watch';

const MINUTE = 60_000;
const start = new Date(2026, 11, 29, 8, 40).getTime();
const walk: WatchSession = { record: 'a', type: 'walking', start, end: start + 26 * MINUTE, source: 'zepp' };
const row = (over: Partial<WatchWorkout> = {}): WatchWorkout => ({ id: 'w', workout_id: 'w', started_at: new Date(walk.start).toISOString(), ended_at: new Date(walk.end).toISOString(), source: 'zepp', meters: 1750, steps: 2310, kcal: 176, heart: null, ...over });
const workout = (id: string, exercise: string, minutes: number, more: Partial<SavedWorkout> = {}, from?: 'watch') =>
  ({ id, name: exercise, performed_on: '2026-12-29', minutes, exercises: [{ id: exercise, name: exercise, kind: 'clock', perSide: false, sets: [], ...(from && { from }) }], ...more }) as SavedWorkout;

it('counts the speed of the walk like the watch shows it', () => {
  expect(speedOf(row())).toBe(4);
  expect(speedOf(row({ meters: null }))).toBeNull();
});

it('takes every workout once, also when two apps recorded it', () => {
  const copy = { ...walk, record: 'b', source: 'samsung', start: walk.start + MINUTE };
  const next = { ...walk, record: 'c', start: walk.end + MINUTE, end: walk.end + 21 * MINUTE };
  expect(newSessions([copy, next, walk], [])).toEqual([walk, next]);
  expect(newSessions([copy, walk], [row()])).toEqual([]);
  // Deleted from the calendar, it stays away.
  expect(newSessions([walk], [row({ workout_id: null })])).toEqual([]);
});

it('leaves out the ones under 5 minutes', () => {
  expect(newSessions([{ ...walk, end: walk.start + 4.9 * MINUTE }], [])).toEqual([]);
  expect(newSessions([{ ...walk, end: walk.start + 5 * MINUTE }], [])).toHaveLength(1);
});

it('knows the activities, and calls the unknown ones other', () => {
  expect(activityFor('walking')).toBe('activity-walk');
  expect(activityFor('strengthTraining')).toBe(WATCH_TRAINING);
  expect(activityFor('curling')).toBe('activity-other');
  expect(activityFor('constructor')).toBe('activity-other');
});

it('finds the workout that the member wrote down, by day, kind and time', () => {
  const find = (kind: string, minutes: number, all: SavedWorkout[], linked = new Set<string>()) => writtenDown({ kind, day: '2026-12-29', minutes }, all, linked)?.id;
  const all = [workout('far', 'activity-walk', 60), workout('near', 'activity-walk', 25), workout('squats', 'goblet-squat', 45)];
  expect(find('activity-walk', 26, all)).toBe('near');
  expect(find('activity-walk', 26, all, new Set(['near']))).toBeUndefined();
  expect(find('activity-run', 26, all)).toBeUndefined();
  expect(find(WATCH_TRAINING, 58, all)).toBe('squats');
  expect(find('activity-walk', 26, [workout('old', 'activity-walk', 26, { performed_on: '2026-12-28' })])).toBeUndefined();
});

it('joins a workout written down after the watch brought it, unless the member worked on the copy', () => {
  const [copy, written] = [workout('w', 'activity-walk', 26, {}, 'watch'), workout('mine', 'activity-walk', 25)];
  expect(writtenLater([row()], [copy, written])).toEqual([{ row: row(), copy, written }]);
  expect(writtenLater([row()], [{ ...copy, note: 'Me shi' }, written])).toEqual([]);
  expect(writtenLater([row()], [copy])).toEqual([]);
});

it('adds up what the minutes say, and takes the number for the whole workout alone', () => {
  const minute = (i: number, value: number, source = 'zepp') => ({ start: start + i * MINUTE, end: start + (i + 1) * MINUTE, value, source });
  const minutes = Array.from({ length: 30 }, (_, i) => minute(i - 2, 80));
  expect(amountIn(minutes, walk)).toBe(26 * 80);
  expect(amountIn([...minutes, { start: walk.start, end: walk.end, value: 2310, source: 'zepp' }], walk)).toBe(2310);
  // The phone in the pocket counts the same steps.
  expect(amountIn([...minutes, minute(3, 90, 'phone')], walk)).toBe(26 * 80);
  expect(amountIn([{ start: start - 600 * MINUTE, end: start + 600 * MINUTE, value: 9000, source: 'zepp' }], walk)).toBeNull();
  // Half of the minute is in the workout.
  expect(amountIn([{ start: start - MINUTE / 2, end: start + MINUTE / 2, value: 80, source: 'zepp' }], walk)).toBe(40);
  expect(amountIn([], walk)).toBeNull();
});

it('gives the steps of a ten-minute block to the walk that filled only a part of it', () => {
  const block = (i: number, value: number) => ({ start: start + (i * 10 - 0.5) * MINUTE, end: start + (i * 10 + 9.5) * MINUTE, value, source: 'zepp' });
  // After the walk the member stood still, so the last block is all walk.
  expect(amountIn([block(0, 926), block(1, 920), block(2, 464)], walk)).toBe(2310);
  // The member walked on without the watch: only the time of the workout counts.
  expect(Math.round(amountIn([block(1, 920), block(2, 920)], walk)!)).toBe(920 + 598);
});

it('makes one heart rate for each minute, from the watch only', () => {
  const beat = (seconds: number, value: number, source = 'zepp') => ({ start: start + seconds * 1000, end: start + seconds * 1000, value, source });
  const heart = heartByMinute([beat(-10, 60), beat(5, 90), beat(50, 95), beat(130, 101), beat(135, 200, 'phone'), beat(200, 0)], walk)!;
  expect(heart).toHaveLength(26);
  expect(heart.slice(0, 4)).toEqual([93, null, 101, null]);
  expect(averageHeart(heart)).toBe(97);
  expect(heartByMinute([beat(5, 90, 'phone')], walk)).toBeNull();
  expect(averageHeart(null)).toBeNull();
});

it('keeps what came first when a later look has less', () => {
  const [early, late] = [{ meters: 1000, steps: null, kcal: 90, heart: [90, null] }, { meters: 1750, steps: 2310, kcal: null, heart: [90, 95] }];
  expect(hasMore(late, early)).toBe(true);
  expect(hasMore(early, early)).toBe(false);
  expect(together(late, early)).toEqual({ meters: 1750, steps: 2310, kcal: 90, heart: [90, 95] });
  expect(whole(0.2, 100)).toBeNull();
  expect(whole(101, 100)).toBeNull();
  expect(whole(99.6, 100)).toBe(100);
});

it('splits the minutes at the limits', () => {
  const limits = zoneLimits(40);
  expect(limits).toEqual({ moderate: 115, hard: 139 });
  expect(zoneMinutes([99, 114, 115, 138, 139, null], limits)).toEqual({ easy: 2, moderate: 2, hard: 1 });
});
