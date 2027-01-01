import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { clearToasts, dismiss, toast, toasts } from './toast';
import { savedNews } from './useSavedToast';
import type { SavedWorkout } from './training';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { clearToasts(); vi.useRealTimers(); });
const titles = () => toasts().map((o) => o.title);

it('shows the newest first and only the last thing that was saved', () => {
  toast({ look: 'saved', title: 'a' });
  toast({ look: 'undo', title: 'b' });
  toast({ look: 'saved', title: 'c' });
  expect(titles()).toEqual(['c', 'b']);
});

it('keeps what can be taken back when there are too many', () => {
  toast({ look: 'undo', title: 'first' });
  for (const title of ['1', '2', '3', '4']) toast({ look: 'error', title });
  expect(titles()).toEqual(['4', '3', '2', 'first']);
});

it('keeps two deleted things with the same name apart', () => {
  toast({ look: 'undo', title: 'same' });
  toast({ look: 'undo', title: 'same' });
  expect(titles()).toEqual(['same', 'same']);
});

it('goes away after its way out', () => {
  const id = toast({ look: 'saved', title: 'a' });
  dismiss(id);
  expect(toasts()[0].leaving).toBe(true);
  vi.runAllTimers();
  expect(toasts()).toEqual([]);
});

// Monday 4 January 2027 to Wednesday.
const workout = (id: string, performed_on: string, kg = 50): SavedWorkout => ({
  id, name: 'Trup i plotë A', performed_on, minutes: 40,
  exercises: [{ id: 'squat', name: 'Ulje', kind: 'weight', perSide: false, sets: [{ kg, reps: 8 }] }],
});

it('says how far the week is, and celebrates the day that fills it', () => {
  const [monday, tuesday, wednesday] = [workout('a', '2027-01-04'), workout('b', '2027-01-05'), workout('c', '2027-01-06')];
  expect(savedNews(tuesday, [tuesday, monday], 3, '2027-01-06')).toMatchObject({ look: 'progress', done: { days: 2, of: 3 } });
  expect(savedNews(wednesday, [wednesday, tuesday, monday], 3, '2027-01-06').look).toBe('win');
  // A second workout on the same day, and one more than planned, only say that they are saved.
  expect(savedNews(workout('d', '2027-01-06'), [workout('d', '2027-01-06'), wednesday, tuesday, monday], 3, '2027-01-06').look).toBe('saved');
  expect(savedNews(wednesday, [wednesday, tuesday, monday], 2, '2027-01-06').look).toBe('saved');
});

it('celebrates a record when the week is not full', () => {
  const [before, now] = [workout('a', '2027-01-04'), workout('b', '2027-01-05', 60)];
  expect(savedNews(now, [now, before], 3, '2027-01-05')).toMatchObject({ look: 'win', text: expect.stringContaining('60') });
});
