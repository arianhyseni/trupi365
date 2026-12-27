import type { Profile, SavedHealth } from '../account/options';
import { SENIOR_AGE } from '../data/fitnessProgram';
import { t } from '../i18n';
import { addDays, partsOf, weekdayOf } from './date';
import type { OwnProgram } from './ownProgram';
import { trainingDaysOf } from './trainingDays';
import { mayTrain } from './week';

export type Feeling = 'good' | 'okay' | 'bad';

export interface SleepNote {
  id: string;
  kind: 'night' | 'nap';
  /** The member's own clock, yyyy-mm-ddThh:mm. */
  started_at: string;
  ended_at: string;
  feeling: Feeling | null;
  /** Falling asleep took long. */
  slow_start: boolean;
}

/** Numbers from the plan the trainer approved on 26/12/2026. */
export const sleepRules = {
  /** Hours of sleep that are good for most people. */
  range: [7, 9], seniorRange: [7, 8],
  /** Minutes of sleep after which training is lighter. */
  lightTraining: 360,
  /** Nights in a week with trouble falling asleep. */
  slowNights: 3,
  /** Nights needed before the average says something. */
  enoughNights: 4,
  /** Minutes between the earliest and the latest time of waking up. */
  wakeSpread: 90,
  /** From this hour on it is too late for a nap. */
  lastNapHour: 16,
} as const;

const DAY = 24 * 60;
/** A longer night is almost surely a wrong time. */
const LONGEST_NIGHT = 16 * 60;

const pad = (value: number) => String(value).padStart(2, '0');
const dayOf = (time: string) => time.slice(0, 10);
export const clockOf = (time: string) => time.slice(11, 16);
const minuteOfDay = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));

/** The device's time now, yyyy-mm-ddThh:mm. */
export const nowLocal = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;

export const wokeOn = (note: SleepNote) => dayOf(note.ended_at);

/** Moves a clock time by some minutes, also over midnight. Times land on quarters of an hour. */
export function moveClock(clock: string, by: 15 | -15): string {
  const at = minuteOfDay(clock);
  const next = (by > 0 ? Math.floor(at / 15) * 15 + 15 : Math.ceil(at / 15) * 15 - 15) + DAY;
  return `${pad(Math.floor(next / 60) % 24)}:${pad(next % 60)}`;
}

/** Reads a typed time, such as 23:15, 2315 or 645. Null while it is not one. */
export function readClock(text: string): string | null {
  const match = /^\s*(\d{1,2})[:. ]?(\d{2})\s*$/.exec(text);
  return match && Number(match[1]) < 24 && Number(match[2]) < 60 ? `${match[1].padStart(2, '0')}:${match[2]}` : null;
}

export function minutesOf({ started_at, ended_at }: Pick<SleepNote, 'started_at' | 'ended_at'>): number {
  const at = (time: string) => { const { year, month, day } = partsOf(dayOf(time)); return Date.UTC(year, month, day) / 60000 + minuteOfDay(clockOf(time)); };
  return at(ended_at) - at(started_at);
}

/** The start and end of a night, from two clock times and the day of waking up. */
export const nightTimes = (day: string, asleep: string, awake: string) => ({
  started_at: `${asleep < awake ? day : addDays(day, -1)}T${asleep}`, ended_at: `${day}T${awake}`,
});

/** The start and end of a nap. It may end after midnight. */
export function napTimes(day: string, from: string, minutes: number) {
  const end = minuteOfDay(from) + minutes;
  return { started_at: `${day}T${from}`, ended_at: `${end >= DAY ? addDays(day, 1) : day}T${pad(Math.floor(end / 60) % 24)}:${pad(end % 60)}` };
}

/** What stops these times from being saved. */
export function sleepProblem(times: Pick<SleepNote, 'started_at' | 'ended_at'>, now: string): string | null {
  if (times.ended_at > now) return t('Kjo orë nuk ka ardhur ende. Kontrollo orët.');
  return minutesOf(times) > LONGEST_NIGHT ? t('Kontrollo orët: dalin më shumë se 16 orë gjumë.') : null;
}

export function lengthText(minutes: number): string {
  const values = { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
  if (values.hours === 0) return t('{minutes} min', values);
  return values.minutes === 0 ? t('{hours} orë', values) : t('{hours} orë {minutes} min', values);
}

export interface SleepDay {
  date: string;
  night: SleepNote | null;
  /** Minutes slept. */
  slept: number;
  napped: number;
}

/** The last 7 days, today last. */
export function sleepWeek(notes: SleepNote[], today: string): SleepDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const ofDay = notes.filter((n) => wokeOn(n) === date);
    const night = ofDay.find((n) => n.kind === 'night') ?? null;
    return { date, night, slept: night ? minutesOf(night) : 0, napped: ofDay.filter((n) => n.kind === 'nap').reduce((sum, n) => sum + minutesOf(n), 0) };
  });
}

/** Where each night stands on a drawing of the week, in minutes after noon the day before, and the full hours around all of them. */
export function nightHours(week: SleepDay[]): { from: number; to: number; at: ([number, number] | null)[] } {
  const at = week.map(({ night, slept }): [number, number] | null => {
    if (!night) return null;
    const end = DAY / 2 + minuteOfDay(clockOf(night.ended_at));
    return [end - slept, end];
  });
  const known = at.filter((night) => night !== null);
  // Without notes, the usual night from 23:00 to 07:00.
  if (!known.length) return { from: 11 * 60, to: 19 * 60, at };
  return { from: Math.floor(Math.min(...known.map(([start]) => start)) / 60) * 60, to: Math.ceil(Math.max(...known.map(([, end]) => end)) / 60) * 60, at };
}

/** The average night in minutes, only over nights that were noted. */
export function averageNight(week: SleepDay[]): number | null {
  const nights = week.filter((d) => d.night);
  return nights.length ? Math.round(nights.reduce((sum, d) => sum + d.slept, 0) / nights.length) : null;
}

/** Minutes between the earliest and the latest clock time, the short way around midnight. */
export function clockSpread(clocks: string[]): number {
  const sorted = clocks.map(minuteOfDay).sort((a, b) => a - b);
  if (sorted.length < 2) return 0;
  const gaps = sorted.map((at, i) => (i ? at - sorted[i - 1] : at + DAY - sorted[sorted.length - 1]));
  return DAY - Math.max(...gaps);
}

export const sleepRange = (birthYear: number | null, today: string): readonly [number, number] =>
  (birthYear !== null && partsOf(today).year - birthYear >= SENIOR_AGE ? sleepRules.seniorRange : sleepRules.range);

/** Whether the member trains today, in the program they use now. */
export function trainsOn(date: string, profile: Profile, health: SavedHealth | null, own: OwnProgram | null): boolean {
  if (!mayTrain(health)) return false;
  const days = own?.in_use && own.days.length ? own.days.map((d) => d.day) : trainingDaysOf(profile);
  return days.includes(weekdayOf(date));
}

export type AdviceId = 'start' | 'birth' | 'slow' | 'light' | 'nap' | 'early' | 'earlier' | 'regular' | 'tired' | 'more' | 'good';

interface Situation {
  /** yyyy-mm-ddThh:mm */
  now: string;
  trainsToday: boolean;
  /** Gave birth in the last 12 months. */
  afterBirth: boolean;
}

/** The one piece of advice for today: the first rule that fits. */
export function sleepAdvice(week: SleepDay[], { now, trainsToday, afterBirth }: Situation): AdviceId {
  const nights = week.flatMap((d) => d.night ?? []);
  if (!nights.length) return 'start';
  // A new mother can't choose when she sleeps, so she never reads that it was too little.
  if (afterBirth) return 'birth';
  if (nights.filter((n) => n.slow_start).length >= sleepRules.slowNights) return 'slow';
  const today = week[week.length - 1];
  const enough = sleepRules.range[0] * 60;
  if (today.night && today.slept <= sleepRules.lightTraining && trainsToday) return 'light';
  if (today.night && today.slept < enough) return today.napped || Number(clockOf(now).slice(0, 2)) >= sleepRules.lastNapHour ? 'early' : 'nap';
  if (nights.length < sleepRules.enoughNights) return 'more';
  if (averageNight(week)! < enough) return 'earlier';
  if (clockSpread(nights.map((n) => clockOf(n.ended_at))) > sleepRules.wakeSpread) return 'regular';
  return nights.filter((n) => n.feeling === 'bad').length >= sleepRules.slowNights ? 'tired' : 'good';
}
