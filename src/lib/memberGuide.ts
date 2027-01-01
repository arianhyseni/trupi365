import type { Profile, SavedHealth } from '../account/options';
import { FASTER_WALK } from '../data/activities';
import { isExtra } from '../data/plans';
import { addDays } from './date';
import { daysBetween, liftsOf, targetOf, type WeightNote } from './goal';
import type { GoalStart, GuideMemory } from './guideMemory';
import { mayTrainAsUsual, stageOf, tiredBy } from './program';
import { comebackOf, type Training } from './progress';
import { isTestDue, testChoice } from './startTest';
import { trainedDays, weekStart, weekStreak } from './streak';
import type { SavedWorkout } from './training';

// What "Java ime" says at its top: one short message, the most important one. Approved by the trainer on 01/01/2027.
// It never stops anyone. Doctor, pregnancy and pain come before the week, so they are not here.

/** Days in a row without rest that are too many: for everyone, and for beginners, in the easy weeks and from 65. */
const MOST_DAYS = { usual: 7, careful: 5 };
/** A week with this many times the usual minutes, and at least this many more, is too much. */
const MUCH_MORE = { times: 1.5, minutes: 60 };
const USUAL_WEEKS = 4;
/** After "Vazhdoj", warnings of this kind stay away for a week. */
const QUIET_DAYS = 7;
/** Offers come back later than warnings. */
const QUIET_OFFER = 28;
/** Something reached is news for this long. */
const NEWS_DAYS = 7;
const SHORT_WEEKS = 3;
const FEWEST_DAYS = 2;
/** A week counts as trained with this many days. */
const TRAINED_DAYS = 2;
const WEEK_MARKS = [4, 8, 12, 26, 52];
const COUNT_MARKS = [1, 10, 25, 50];
/** The goal: weeks of training, or how much more the main exercise lifts. Half of it is halfway. */
const GOAL_WEEKS = { muscle: 16, other: 12 };
const GOAL_LIFT = 20;
/** Weeks with the main exercise before its weight says something. A first weight is often too low. */
const LIFT_WEEKS = 4;

export type Win =
  | { kind: 'count'; id: string; count: number; /** The day of the first workout. */ from: string }
  | { kind: 'weeks'; id: string; weeks: number }
  | { kind: 'half' | 'goal'; id: string; from: string };

export interface GoalProgress {
  unit: 'kg' | 'percent' | 'weeks';
  done: number;
  of: number;
}

export type Message =
  /** Too much training. */
  | { kind: 'row'; days: number; /** Trained today already, so the rest is for tomorrow. */ today: boolean }
  | { kind: 'load' }
  | { kind: 'tired'; id: string; may: boolean }
  /** Back after a break. */
  | { kind: 'health'; last: string }
  | { kind: 'back'; last: string; easy: 'first' | 'week' | 'weeks' | 'again'; /** May have the normal workout after all. */ may: boolean }
  | { kind: 'days'; days: number }
  | { kind: 'win'; win: Win }
  | { kind: 'nextGoal' }
  | { kind: 'stuck'; offer: 'food' | 'walk' | 'test' | 'swap' }
  | { kind: 'next'; /** Workouts left this week. */ left: number; first: boolean; goal: GoalProgress | null };

export interface GuideInput {
  profile: Profile;
  health: SavedHealth | null;
  training: Training;
  /** Workouts a week in the program the member follows. */
  planned: number;
  /** Trains with a program they made, which the site does not change. */
  own: boolean;
  /** Oldest first. Null until they are loaded, and for other goals. */
  notes: WeightNote[] | null;
  lastTest: string | null;
  memory: GuideMemory;
}

const dayOf = (w: SavedWorkout) => w.performed_on;
const upTo = (workouts: SavedWorkout[], day: string) => workouts.filter((w) => w.performed_on <= day);
const datesOf = (workouts: SavedWorkout[]) => workouts.filter((w) => !isExtra(w.name)).map(dayOf);

const LIGHT = ['activity-walk', FASTER_WALK, 'activity-yoga'];
/** Walks and yoga are rest. */
const isLight = ({ exercises }: SavedWorkout) => exercises.length > 0 && exercises.every((e) => LIGHT.includes(e.id));

/** Days in a row with a demanding workout, up to today or yesterday. */
export function daysInARow({ today, workouts }: Training): { days: number; today: boolean } {
  const hard = new Set(workouts.filter((w) => !isLight(w)).map(dayOf));
  const now = hard.has(today);
  let days = now ? 1 : 0;
  while (hard.has(addDays(today, -days - (now ? 0 : 1)))) days++;
  return { days, today: now };
}

/** Whether this week has far more minutes than the four before it. Without the minutes of every workout nobody knows. */
export function isFarMore({ today, workouts }: Training): boolean {
  const monday = weekStart(today);
  const from = addDays(monday, -7 * USUAL_WEEKS);
  if (!workouts.some((w) => w.performed_on < addDays(from, 7))) return false;
  const counted = upTo(workouts, today).filter((w) => w.performed_on >= from && !isLight(w));
  if (counted.some((w) => !w.minutes)) return false;
  const minutes = (all: SavedWorkout[]) => all.reduce((sum, w) => sum + (w.minutes ?? 0), 0);
  const now = minutes(counted.filter((w) => w.performed_on >= monday));
  const usual = minutes(counted.filter((w) => w.performed_on < monday)) / USUAL_WEEKS;
  return usual > 0 && now > MUCH_MORE.times * usual && now - usual >= MUCH_MORE.minutes;
}

/** The days a week that really fit, when three weeks in a row had fewer than planned. Null when the plan fits. */
export function fittingDays(dates: string[], planned: number, today: string): number | null {
  const done = Array.from({ length: SHORT_WEEKS }, (_, i) => trainedDays(dates, addDays(weekStart(today), -7 * (i + 1))));
  if (done.some((days) => days < 1 || days >= planned)) return null;
  const days = Math.max(FEWEST_DAYS, Math.round(done.reduce((sum, n) => sum + n, 0) / SHORT_WEEKS));
  return days < planned ? days : null;
}

const highest = (marks: number[], now: number, before: number) => marks.filter((m) => m <= now && m > before).at(-1);

/** The workouts that are praised: 1, 10, 25, 50, 100 and every hundred after that. */
const countMarks = (count: number) => [...COUNT_MARKS, ...Array.from({ length: Math.floor(count / 100) }, (_, i) => 100 * (i + 1))];

/** Which goal this is, so a new one starts from the beginning. */
export const goalKey = (profile: Profile, health: SavedHealth | null) => `${profile.goal} ${targetOf(profile, health) ?? ''}`.trim();

/** Where the goal starts: at the beginning for the first one this device sees, today for the next ones. */
export function goalStart({ profile, health, training, notes, memory }: Pick<GuideInput, 'profile' | 'health' | 'training' | 'notes' | 'memory'>): GoalStart {
  const key = goalKey(profile, health);
  const { goal } = memory;
  // The first weight is filled in once there is one.
  if (goal?.key === key && (goal.noted || !notes?.length)) return goal;
  const first = !goal || (goal.key === key && goal.since <= profile.program_from);
  return { key, since: goal?.key === key ? goal.since : first ? profile.program_from : training.today, noted: (first ? notes?.[0] : notes?.at(-1))?.noted_on ?? null };
}

/** How far the goal is on a day, or null when nothing can be told yet. */
function goalOn(day: string, { profile, health, training, notes }: GuideInput, start: GoalStart): GoalProgress | null {
  const workouts = upTo(training.workouts, day);
  const target = targetOf(profile, health);
  if (profile.goal === 'weight' && target !== null) {
    const now = notes?.filter((n) => n.noted_on <= day).at(-1);
    // When that note was deleted, the next one counts.
    const from = notes?.find((n) => start.noted !== null && n.noted_on >= start.noted);
    if (!now || !from || from.kg <= target) return null;
    const kg = (value: number) => Math.round(value * 10) / 10;
    return { unit: 'kg', done: Math.max(0, kg(from.kg - now.kg)), of: kg(from.kg - target) };
  }
  if (profile.goal === 'strength') {
    const main = liftsOf(workouts.filter((w) => w.performed_on >= start.since), day).find((lift) => lift.measure === 'kg');
    if (!main || main.points.length < LIFT_WEEKS) return null;
    return { unit: 'percent', done: Math.max(0, Math.floor((Math.max(...main.points) / main.points[0] - 1) * 100 + 1e-9)), of: GOAL_LIFT };
  }
  const perWeek = new Map<string, Set<string>>();
  for (const date of workouts.map(dayOf)) if (date >= start.since) perWeek.set(weekStart(date), (perWeek.get(weekStart(date)) ?? new Set()).add(date));
  return { unit: 'weeks', done: [...perWeek.values()].filter((days) => days.size >= TRAINED_DAYS).length, of: profile.goal === 'muscle' ? GOAL_WEEKS.muscle : GOAL_WEEKS.other };
}
const shareOf = (goal: GoalProgress | null) => (goal ? goal.done / goal.of : 0);

/** What was reached in the last days, the biggest first. */
export function winsOf(input: GuideInput, start = goalStart(input)): Win[] {
  const { training: { today, workouts }, planned } = input;
  const before = addDays(today, -NEWS_DAYS);
  const wins: Win[] = [];
  const [now, then] = [shareOf(goalOn(today, input, start)), shareOf(goalOn(before, input, start))];
  if (now >= 1 && then < 1) wins.push({ kind: 'goal', id: `goal ${start.key} ${start.since}`, from: start.since });
  else if (now >= 0.5 && now < 1 && then < 0.5) wins.push({ kind: 'half', id: `half ${start.key} ${start.since}`, from: start.since });

  const dates = upTo(workouts, today).map(dayOf).sort();
  const count = highest(countMarks(dates.length), dates.length, dates.filter((d) => d <= before).length);
  if (count) wins.push({ kind: 'count', id: `count ${count}`, count, from: dates[0] });

  if (planned > 0) {
    const counted = datesOf(upTo(workouts, today));
    const streak = weekStreak(counted, planned, today);
    const weeks = highest(WEEK_MARKS, streak, weekStreak(counted.filter((d) => d <= before), planned, before));
    const open = trainedDays(counted, weekStart(today)) >= planned ? 1 : 0;
    if (weeks) wins.push({ kind: 'weeks', id: `weeks ${weeks} ${addDays(weekStart(today), -7 * (streak - open))}`, weeks });
  }
  return wins;
}

/** Whether four weeks of regular training changed nothing. */
function isStuck({ profile, health, training: { today, workouts }, notes }: GuideInput): boolean {
  const monday = weekStart(today);
  const dates = workouts.map(dayOf);
  for (let week = 1; week <= USUAL_WEEKS; week++) if (trainedDays(dates, addDays(monday, -7 * week)) < TRAINED_DAYS) return false;
  const since = addDays(monday, -7 * USUAL_WEEKS);
  if (targetOf(profile, health) !== null) {
    const noted = notes?.filter((n) => n.noted_on >= since && n.noted_on <= today) ?? [];
    return noted.length > 1 && daysBetween(noted[0].noted_on, noted.at(-1)!.noted_on) >= 7 * (USUAL_WEEKS - 1) && noted.at(-1)!.kg >= noted[0].kg;
  }
  if (profile.goal !== 'strength' && profile.goal !== 'muscle') return false;
  const lifts = liftsOf(workouts.filter((w) => w.performed_on >= since), today).filter((lift) => lift.points.length >= USUAL_WEEKS - 1);
  return lifts.length > 0 && lifts.every(({ points }) => Math.max(...points) <= points[0]);
}

/** The one message of the day. */
export function messageFor(input: GuideInput): Message {
  const { profile, health, training, planned, own, lastTest, memory } = input;
  const { today, workouts } = training;
  const stage = stageOf(profile, health, training);
  const may = mayTrainAsUsual(stage.senior, health);
  const isQuiet = (kind: string, days: number) => { const put = memory.quiet?.[kind]; return put !== undefined && daysBetween(put, today) < days; };

  if (!isQuiet('rest', QUIET_DAYS) && !isQuiet('today', 1)) {
    const row = daysInARow(training);
    const most = stage.level === 'beginner' || stage.easy || stage.senior ? MOST_DAYS.careful : MOST_DAYS.usual;
    if (row.days >= most) return { kind: 'row', ...row };
    if (isFarMore(training)) return { kind: 'load' };
  }
  if (stage.tired && !own && !isQuiet(tiredBy(training), QUIET_DAYS)) return { kind: 'tired', id: tiredBy(training), may };

  const comeback = comebackOf(training);
  if (comeback) {
    const { last, easy } = comeback;
    if (easy === 'weeks' && !isQuiet(`health ${last}`, QUIET_OFFER)) return { kind: 'health', last };
    // Once the normal workout is chosen, there is nothing left to say.
    if (!isQuiet(`back ${last}`, QUIET_OFFER) && !memory.normal?.includes(last)) return { kind: 'back', last, easy: easy === 'weeks' && stage.easy ? 'again' : easy, may: may && !own };
  }
  const dates = datesOf(upTo(workouts, today));
  const days = own || isQuiet('days', QUIET_OFFER) ? null : fittingDays(dates, planned, today);
  if (days) return { kind: 'days', days };

  const start = goalStart(input);
  const win = winsOf(input, start).find(({ id }) => !memory.praised?.includes(id));
  if (win) return { kind: 'win', win };
  const goal = goalOn(today, input, start);
  if (shareOf(goal) >= 1 && !isQuiet('nextGoal', QUIET_OFFER)) return { kind: 'nextGoal' };

  if (shareOf(goal) < 1 && isStuck(input)) {
    const ready = testChoice(profile, health, stage.easy, today).status === 'ready' && isTestDue(lastTest, today);
    const offers = targetOf(profile, health) !== null ? (['food', 'walk'] as const) : ready ? (['test', 'swap'] as const) : (['swap'] as const);
    // One at a time: the second comes four weeks after the first, when that did not help.
    if (!offers.some((offer) => isQuiet(offer, QUIET_OFFER))) {
      const offer = offers.find((o) => !isQuiet(o, 2 * QUIET_OFFER));
      if (offer) return { kind: 'stuck', offer };
    }
  }
  return { kind: 'next', left: Math.max(0, planned - trainedDays(dates, weekStart(today))), first: !workouts.length, goal };
}
