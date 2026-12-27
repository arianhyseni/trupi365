import { describe, expect, it } from 'vitest';
import { readyNames } from '../data/readyWorkouts';
import type { SavedWorkout } from './training';
import { GRID, dayOfYear, daysIn, mayShareYear, spotsOf, summaryOf, yearDays, yearsOf } from './year';
import { cardFacts } from './yearCard';

let n = 0;
const done = (performed_on: string, minutes: number | null = 40, name = 'A'): SavedWorkout => ({ id: String(++n), name, performed_on, minutes, exercises: [] });

describe('the number 365', () => {
  const spots = spotsOf(365);
  it('has 117 squares in the 3, 130 in the 6 and 118 in the 5', () => {
    const inNumber = (i: number) => spots.filter(({ x }) => Math.floor(x / 13) === i).length;
    expect([0, 1, 2].map(inNumber)).toEqual([117, 130, 118]);
    expect(new Set(spots.map(({ x, y }) => `${x},${y}`)).size).toBe(365);
  });
  it('is filled column by column, from the top', () => {
    expect(spots[0]).toEqual({ x: 0, y: 1 });
    for (let i = 1; i < spots.length; i++) {
      const [a, b] = [spots[i - 1], spots[i]];
      expect(b.x > a.x || (b.x === a.x && b.y > a.y), String(i)).toBe(true);
    }
  });
  it('gets one more square at the end in a leap year', () => {
    const leap = spotsOf(366);
    expect(leap.slice(0, 365)).toEqual(spots);
    expect(leap[365]).toEqual({ x: GRID.width - 1, y: GRID.height - 1 });
    expect(spots).not.toContainEqual(leap[365]);
  });
});

describe('days of the year', () => {
  it('counts from 1 January, also in a leap year', () => {
    expect([2026, 2027, 2028, 2100, 2000].map(daysIn)).toEqual([365, 365, 366, 365, 366]);
    expect(dayOfYear('2027-01-01')).toBe(1);
    expect(dayOfYear('2027-03-01')).toBe(60);
    expect(dayOfYear('2028-03-01')).toBe(61);
    expect(yearDays([], '2028-05-01')).toHaveLength(366);
    expect(yearDays([], '2028-05-01').at(-1)?.date).toBe('2028-12-31');
  });
  const kinds = (workouts: SavedWorkout[], today = '2027-01-10') => yearDays(workouts, today).slice(0, 12).map((d) => d.kind);
  it('has the full color from 30 minutes, and counts a workout without minutes as a normal one', () => {
    expect(kinds([done('2027-01-02', 30), done('2027-01-03', 29), done('2027-01-04', null)]).slice(0, 5)).toEqual(['rest', 'trained', 'short', 'trained', 'rest']);
  });
  it('adds up the minutes of one day', () => {
    expect(kinds([done('2027-01-02', 15), done('2027-01-02', 15)])[1]).toBe('trained');
  });
  it('knows today from the days to come', () => {
    expect(kinds([]).slice(8)).toEqual(['rest', 'rest', 'ahead', 'ahead']);
  });
  it('leaves out other years', () => {
    expect(summaryOf(yearDays([done('2026-12-31'), done('2027-01-01')], '2027-01-10')).workouts).toBe(1);
  });
  it('keeps every year with a workout, newest first, and always the one of today', () => {
    const all = [done('2027-01-02'), done('2024-05-01'), done('2026-12-31'), done('2026-03-01')];
    expect(yearsOf(all, '2027-01-10')).toEqual([2027, 2026, 2024]);
    expect(yearsOf(all, '2028-01-01')).toEqual([2028, 2027, 2026, 2024]);
    expect(yearsOf([], '2027-01-10')).toEqual([2027]);
  });
  it('shows an earlier year whole, with only its own workouts', () => {
    const days = yearDays([done('2026-12-31'), done('2027-01-01')], '2027-01-10', 2026);
    expect([days.length, days[0].date, days[364].kind, summaryOf(days).workouts]).toEqual([365, '2026-01-01', 'trained', 1]);
    expect(days.some((d) => d.kind === 'ahead')).toBe(false);
    expect(yearDays([], '2029-01-10', 2028)).toHaveLength(366);
  });
  it('opens the planned workout of a day before an extra one', () => {
    const [, day] = yearDays([done('2027-01-02', 20, readyNames[0]), done('2027-01-02')], '2027-01-10');
    expect(day.workouts.map((w) => w.name)).toEqual(['A', readyNames[0]]);
  });
});

describe('the summary', () => {
  it('counts workouts for each month and finds the strongest one', () => {
    const { workouts, minutes, months, strongest } = summaryOf(yearDays([done('2027-01-02'), done('2027-03-02'), done('2027-03-02', 20), done('2027-03-05', null)], '2027-12-10'));
    expect([workouts, minutes, months[0], months[2], strongest]).toEqual([4, 100, 1, 3, 2]);
  });
  it('takes the longer month when two have as many workouts', () => {
    expect(summaryOf(yearDays([done('2027-01-02', 30), done('2027-02-02', 45), done('2027-03-02', 20)], '2027-12-10')).strongest).toBe(1);
  });
  it('has no strongest month without a workout', () => {
    expect(summaryOf(yearDays([], '2027-12-10')).strongest).toBeNull();
  });
});

describe('the picture', () => {
  const summary = (...workouts: SavedWorkout[]) => summaryOf(yearDays(workouts, '2027-12-31'));
  it('is there from 1 December, once there is a workout', () => {
    expect(mayShareYear('2027-11-30', { workouts: 5 })).toBe(false);
    expect(mayShareYear('2027-12-01', { workouts: 1 })).toBe(true);
    expect(mayShareYear('2027-12-31', { workouts: 0 })).toBe(false);
  });
  it('stays there for an earlier year', () => {
    expect(mayShareYear('2027-01-01', { workouts: 5 }, 2026)).toBe(true);
    expect(mayShareYear('2027-01-01', { workouts: 0 }, 2026)).toBe(false);
    expect(mayShareYear('2027-01-01', { workouts: 5 }, 2027)).toBe(false);
  });
  it('shows only workouts, time and the strongest month', () => {
    expect(cardFacts(summary(done('2027-09-01', 60), done('2027-09-03', 65)))).toEqual([{ value: '2', label: 'stërvitje' }, { value: '2', label: 'orë' }, { value: 'sht', label: 'muaji më i fortë' }]);
  });
  it('shows minutes below an hour, and no time that nobody wrote down', () => {
    expect(cardFacts(summary(done('2027-09-01', 25)))[1]).toEqual({ value: '25', label: 'minuta' });
    expect(cardFacts(summary(done('2027-09-01', null)))).toHaveLength(2);
  });
});
