import { expect, it } from 'vitest';
import { isTime, reminderDays } from './reminders';

// 28/12/2026 is a Monday.
const at = (hour: number, minute = 0) => new Date(2026, 11, 28, hour, minute);
const days = [0, 2, 4];

it('reminds on the training days of the next four weeks', () => {
  const all = reminderDays({ days, trained: [] }, '18:00', at(9));
  expect(all).toHaveLength(12);
  expect(all.slice(0, 4)).toEqual(['2026-12-28', '2026-12-30', '2027-01-01', '2027-01-04']);
});
it('leaves out today once the time has passed or the workout is done', () => {
  expect(reminderDays({ days, trained: [] }, '18:00', at(18, 1))[0]).toBe('2026-12-30');
  expect(reminderDays({ days, trained: ['2026-12-28'] }, '18:00', at(9))[0]).toBe('2026-12-30');
});
it('leaves a complete week in peace', () => {
  expect(reminderDays({ days: [0, 4], trained: ['2026-12-28', '2026-12-29'] }, '18:00', at(20))[0]).toBe('2027-01-04');
});
it('knows a time from a no', () => {
  expect([isTime('07:30'), isTime('off'), isTime(null), isTime('25:00')]).toEqual([true, false, false, false]);
});
