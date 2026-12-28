import type { OwnProgram } from './ownProgram';
import { describe, expect, it } from 'vitest';
import type { Profile, SavedHealth } from '../account/options';
import { averageNight, clockSpread, lengthText, minutesOf, moveClock, napTimes, nightHours, nightTimes, readClock, sleepAdvice, sleepProblem, sleepRange, sleepWeek, trainsOn, type SleepNote } from './sleep';
import { addDays } from './date';

const TODAY = '2026-12-26';
const note = (daysAgo: number, asleep: string, awake: string, more: Partial<SleepNote> = {}): SleepNote =>
  ({ id: `${daysAgo}`, kind: 'night', ...nightTimes(addDays(TODAY, -daysAgo), asleep, awake), feeling: null, slow_start: false, ...more });
const nap = (daysAgo: number): SleepNote => ({ ...note(daysAgo, '14:00', '14:20'), kind: 'nap', ...napTimes(addDays(TODAY, -daysAgo), '14:00', 20) });
const advice = (notes: SleepNote[], more = {}) => sleepAdvice(sleepWeek(notes, TODAY), { now: `${TODAY}T09:00`, trainsToday: false, afterBirth: false, ...more });
const nights = (count: number, asleep: string, awake: string, more?: Partial<SleepNote>) => Array.from({ length: count }, (_, i) => note(i, asleep, awake, more));

describe('times', () => {
  it('puts a night on the day of waking up, also for people who sleep by day', () => {
    expect(nightTimes(TODAY, '23:15', '06:45')).toEqual({ started_at: '2026-12-25T23:15', ended_at: '2026-12-26T06:45' });
    expect(nightTimes(TODAY, '00:15', '06:45')).toEqual({ started_at: '2026-12-26T00:15', ended_at: '2026-12-26T06:45' });
    expect(minutesOf(nightTimes(TODAY, '08:00', '15:30'))).toBe(450);
    expect(minutesOf(nightTimes('2027-01-01', '22:00', '06:00'))).toBe(480);
    expect(napTimes(TODAY, '23:50', 20).ended_at).toBe('2026-12-27T00:10');
  });

  it('moves in quarters over midnight', () => {
    expect(moveClock('23:45', 15)).toBe('00:00');
    expect(moveClock('00:00', -15)).toBe('23:45');
    expect(moveClock('06:50', 15)).toBe('07:00');
    expect(moveClock('06:50', -15)).toBe('06:45');
  });

  it('reads typed times', () => {
    expect(['23:15', '2315', '645', '6.45', '24:00', '12:60', '23:', '7', ''].map(readClock)).toEqual(['23:15', '23:15', '06:45', '06:45', null, null, null, null, null]);
  });

  it('stops impossible times', () => {
    expect(sleepProblem(nightTimes(TODAY, '23:00', '06:00'), `${TODAY}T06:00`)).toBeNull();
    expect(sleepProblem(nightTimes(TODAY, '23:00', '06:00'), `${TODAY}T05:59`)).toMatch(/nuk ka ardhur/);
    expect(sleepProblem(nightTimes(TODAY, '06:00', '05:00'), `${TODAY}T09:00`)).toMatch(/16 orë/);
    // The same time twice is a whole day, not zero.
    expect(sleepProblem(nightTimes(TODAY, '06:00', '06:00'), `${TODAY}T09:00`)).toMatch(/16 orë/);
  });

  it('measures the spread of clock times the short way', () => {
    expect(clockSpread(['23:30', '00:30'])).toBe(60);
    expect(clockSpread(['06:00', '07:30', '06:30'])).toBe(90);
    expect(clockSpread(['06:00'])).toBe(0);
  });

  it('writes lengths', () => expect([390, 420, 20].map(lengthText)).toEqual(['6 orë 30 min', '7 orë', '20 min']));
});

describe('the week', () => {
  it('has seven days, averages only noted nights and counts naps apart', () => {
    const week = sleepWeek([note(0, '23:00', '07:00'), note(2, '23:00', '05:00'), nap(2), note(7, '23:00', '03:00')], TODAY);
    expect(week.map((d) => d.slept)).toEqual([0, 0, 0, 0, 360, 0, 480]);
    expect(week[4].napped).toBe(20);
    expect(averageNight(week)).toBe(420);
    expect(averageNight(sleepWeek([], TODAY))).toBeNull();
  });

  it('knows the good range and the training days', () => {
    expect([sleepRange(1990, TODAY), sleepRange(1961, TODAY), sleepRange(null, TODAY)]).toEqual([[7, 9], [7, 8], [7, 9]]);
    const member = { sport: 'fitness', days_per_week: 2, training_days: [5, 1] } as Profile;
    expect(trainsOn(TODAY, member, null, null)).toBe(true);
    expect(trainsOn(TODAY, member, null, { in_use: true, days: [{ day: 0, name: '', exercises: [] }] } as unknown as OwnProgram)).toBe(false);
    expect(trainsOn(TODAY, member, { needs_doctor: true, doctor_agreed: false } as SavedHealth, null)).toBe(false);
  });

  it('puts the nights between full hours, also for someone who sleeps by day', () => {
    const hours = nightHours(sleepWeek([note(0, '23:10', '06:40'), note(1, '00:30', '07:00')], TODAY));
    expect([hours.from, hours.to]).toEqual([11 * 60, 19 * 60]);
    expect(hours.at[6]).toEqual([11 * 60 + 10, 18 * 60 + 40]);
    expect(hours.at[5]).toEqual([12 * 60 + 30, 19 * 60]);
    expect(hours.at[0]).toBeNull();
    expect(nightHours(sleepWeek([note(0, '08:15', '15:30')], TODAY))).toMatchObject({ from: 20 * 60, to: 28 * 60 });
    expect(nightHours(sleepWeek([], TODAY))).toMatchObject({ from: 11 * 60, to: 19 * 60 });
  });
});

describe('advice, the first rule that fits', () => {
  it('starts with trouble falling asleep, before any nap', () => {
    expect(advice(nights(3, '01:00', '06:00', { slow_start: true }), { trainsToday: true })).toBe('slow');
    expect(advice(nights(2, '01:00', '06:00', { slow_start: true }), { trainsToday: true })).toBe('light');
  });

  it('asks for lighter training after 6 hours or less on a training day', () => {
    expect(advice(nights(1, '00:00', '06:00'), { trainsToday: true })).toBe('light');
    expect(advice(nights(1, '00:00', '06:01'), { trainsToday: true })).toBe('nap');
    expect(advice(nights(1, '00:00', '06:00'))).toBe('nap');
  });

  it('offers a nap under 7 hours, unless it is too late or done', () => {
    expect(advice(nights(1, '00:00', '06:59'))).toBe('nap');
    expect(advice(nights(1, '00:00', '06:59'), { now: `${TODAY}T16:00` })).toBe('early');
    expect(advice([...nights(1, '00:00', '06:59'), nap(0)])).toBe('early');
    expect(advice(nights(1, '00:00', '07:00'))).toBe('more');
  });

  it('looks at the average and the regular times from 4 nights on', () => {
    const today = note(0, '23:00', '06:00');
    expect(advice([today, note(1, '00:00', '06:00'), note(2, '00:00', '06:00')])).toBe('more');
    expect(advice([today, note(1, '00:00', '06:00'), note(2, '00:00', '06:00'), note(3, '00:00', '06:00')])).toBe('earlier');
    expect(advice([today, note(1, '23:00', '07:30'), note(2, '23:00', '06:00'), note(3, '23:00', '06:00')])).toBe('good');
    expect(advice([today, note(1, '23:00', '07:31'), note(2, '23:00', '06:00'), note(3, '23:00', '06:00')])).toBe('regular');
  });

  it('does not call sleep good when the member often feels bad', () => {
    expect(advice(nights(5, '23:00', '07:00', { feeling: 'bad' }))).toBe('tired');
    expect(advice(nights(5, '23:00', '07:00'))).toBe('good');
  });

  it('never tells someone who gave birth that it was too little', () => {
    expect(advice(nights(5, '02:00', '06:00', { slow_start: true }), { afterBirth: true, trainsToday: true })).toBe('birth');
  });

  it('asks for a first night, also when the last notes are old', () => {
    expect(advice([])).toBe('start');
    expect(advice([note(9, '23:00', '07:00')])).toBe('start');
  });
});
