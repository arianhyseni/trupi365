import { partsOf, toIso } from './date';
import { isExtra } from '../data/plans';
import { totalKg } from './records';
import { topExercises, type TopExercise } from './reports';
import type { SavedWorkout } from './training';

/** From this many minutes a day has the full color. */
export const LONG_MINUTES = 30;

/** trained: 30 minutes or more. short: less than that. rest: no workout. ahead: still to come. */
export type DayKind = 'trained' | 'short' | 'rest' | 'ahead';

export interface YearDay {
  date: string;
  kind: DayKind;
  workouts: SavedWorkout[];
}

/** The place of a square, counted in squares from the top left. */
export interface Spot { x: number; y: number }

const WIDTH = 11;
const HEIGHT = 17;
/** Three thick lines across every number, with the sides between them. */
const LINES = [0, 1, 2, 7, 8, 9, 14, 15, 16];
const CORNERS = ['0,0', '10,0', '0,16', '10,16'];
/** The numbers of 365, and the squares left out where a line ends or bends. */
const NUMBERS = [
  { left: [false, false], right: [true, true], cut: ['0,7', '0,9'] },
  { left: [true, true], right: [false, true], cut: ['10,7'] },
  { left: [true, false], right: [false, true], cut: ['10,7'] },
];
/** One empty column and one more for air between two numbers. */
const STEP = WIDTH + 2;
export const GRID = { width: 2 * STEP + WIDTH, height: HEIGHT };

/** The squares of the number 365, column by column. A leap year also fills the last corner. */
export function spotsOf(days: number): Spot[] {
  const spots = NUMBERS.flatMap(({ left, right, cut }, n) => {
    const own: Spot[] = [];
    for (let x = 0; x < WIDTH; x++) for (let y = 0; y < HEIGHT; y++) {
      if ([...CORNERS, ...cut].includes(`${x},${y}`)) continue;
      const half = y < LINES[3] ? 0 : 1;
      if (LINES.includes(y) || (x < 3 && left[half]) || (x > 7 && right[half])) own.push({ x: n * STEP + x, y });
    }
    return own;
  });
  return days > spots.length ? [...spots, { x: GRID.width - 1, y: HEIGHT - 1 }] : spots;
}

const DAY = 86_400_000;
const time = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
/** 1 is 1 January. */
export const dayOfYear = (iso: string) => (time(iso) - time(`${iso.slice(0, 4)}-01-01`)) / DAY + 1;
export const daysIn = (year: number) => dayOfYear(toIso(year, 11, 31));

/** The minutes of a day are added up. A workout without minutes counts as a normal one. */
function kindOf(workouts: SavedWorkout[]): DayKind {
  if (!workouts.length) return 'rest';
  return workouts.reduce((sum, w) => sum + (w.minutes ?? LONG_MINUTES), 0) >= LONG_MINUTES ? 'trained' : 'short';
}

/** The year of today and every earlier one with a saved workout, newest first. */
export function yearsOf(workouts: SavedWorkout[], today: string): number[] {
  const now = partsOf(today).year;
  const past = workouts.map((w) => partsOf(w.performed_on).year).filter((year) => year < now);
  return [...new Set([now, ...past])].sort((a, b) => b - a);
}

/** Every day of a year, or of the year that `today` is in. The planned workout of a day comes before an extra one, as in the calendar. */
export function yearDays(workouts: SavedWorkout[], today: string, year = partsOf(today).year): YearDay[] {
  const byDate = new Map<string, SavedWorkout[]>();
  for (const w of workouts) byDate.set(w.performed_on, [...(byDate.get(w.performed_on) ?? []), w]);
  return Array.from({ length: daysIn(year) }, (_, i) => {
    const date = toIso(year, 0, i + 1);
    if (date > today) return { date, kind: 'ahead', workouts: [] };
    const own = [...(byDate.get(date) ?? [])].sort((a, b) => Number(isExtra(a.name)) - Number(isExtra(b.name)));
    return { date, kind: kindOf(own), workouts: own };
  });
}

/** Exercises named in the review of a year. */
const TOP = 3;

export interface YearSummary {
  workouts: number;
  /** Only minutes that were written down. */
  minutes: number;
  /** Workouts in each month, from January. */
  months: number[];
  /** The month with the most workouts, then with the most minutes. Null without any workout. 0 is January. */
  strongest: number | null;
  /** Kilograms lifted in all sets. */
  kg: number;
  /** The exercises done in most workouts. */
  top: TopExercise[];
}

export function summaryOf(days: YearDay[]): YearSummary {
  const months = Array<number>(12).fill(0);
  const minutes = Array<number>(12).fill(0);
  for (const { date, workouts } of days) {
    const { month } = partsOf(date);
    months[month] += workouts.length;
    minutes[month] += workouts.reduce((sum, w) => sum + (w.minutes ?? 0), 0);
  }
  const best = months.reduce((top, n, m) => (n > months[top] || (n === months[top] && minutes[m] > minutes[top]) ? m : top), 0);
  const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);
  const all = days.flatMap((d) => d.workouts);
  return { workouts: sum(months), minutes: sum(minutes), months, strongest: months[best] ? best : null, kg: totalKg(all), top: topExercises(all, TOP) };
}

/** The picture of a year can be shared from its December on, once there is a workout to show. */
export const mayShareYear = (today: string, { workouts }: Pick<YearSummary, 'workouts'>, year = partsOf(today).year) => today >= toIso(year, 11, 1) && workouts > 0;
