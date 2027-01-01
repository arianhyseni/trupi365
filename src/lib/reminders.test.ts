import { expect, it } from 'vitest';
import { awayDays, isTime, nextReminder, reminderDays } from './reminders';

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
it('names the next reminder, which is not today on a day without training', () => {
  const tuesday = new Date(2026, 11, 29, 10, 5);
  expect(nextReminder({ days, trained: [] }, '10:10', tuesday)).toBe('2026-12-30');
  expect(nextReminder({ days: [1], trained: [] }, '10:10', tuesday)).toBe('2026-12-29');
  expect(nextReminder(null, '10:10', tuesday)).toBeNull();
});
it('follows a missed workout to the day where the week shows it', () => {
  const tuesday = new Date(2026, 11, 29, 9);
  const moved = { days: [0], trained: [], week: '2026-12-28', left: ['2026-12-29'] };
  expect(reminderDays(moved, '18:00', tuesday).slice(0, 2)).toEqual(['2026-12-29', '2027-01-04']);
  expect(reminderDays({ ...moved, left: [] }, '18:00', tuesday)[0]).toBe('2027-01-04');
  // A week from before says nothing about this one.
  expect(reminderDays({ ...moved, week: '2026-12-21', left: ['2026-12-22'] }, '18:00', at(9))[0]).toBe('2026-12-28');
});
it('says a word after 7 and 14 days away, and then no more about it', () => {
  expect(awayDays({ trained: ['2026-12-20', '2026-12-24'] }, '18:00', at(9))).toEqual([{ day: '2026-12-31', away: 7 }, { day: '2027-01-07', away: 14 }]);
  expect(awayDays({ trained: ['2026-12-16'] }, '18:00', at(9)).map((a) => a.away)).toEqual([14]);
  expect(awayDays({ trained: ['2026-12-01'] }, '18:00', at(9))).toEqual([]);
  expect(awayDays({ trained: [] }, '18:00', at(9))).toEqual([]);
});
