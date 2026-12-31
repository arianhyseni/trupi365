import type { Profile, SavedHealth } from '../account/options';
import { RUN_5K, activityOf } from '../data/activities';
import { workoutName } from '../data/plans';
import { t } from '../i18n';
import type { Segment } from './aerobics';
import { addDays } from './date';
import { mayGoFaster } from './fasterWalk';
import { stageOf } from './program';
import type { Training } from './progress';
import { weekStart } from './streak';
import type { SavedWorkout } from './training';

// From the idea of three runs a week with a shorter one in the middle (Hal Higdon, 5K, Novice), with minutes and walks of our own for people who never ran.
// The trainer still has to check the numbers.

/** One day of the program, in minutes: so many runs, with a walk between them. */
export interface RunDay { times: number; run: number; walk: number }

const day = (times: number, run: number, walk = 0): RunDay => ({ times, run, walk });
/** Eight weeks with three runs each. The last run has no minutes, because it is 5 km long. */
export const runWeeks: (RunDay | '5km')[][] = [
  [day(8, 1, 2), day(6, 1, 2), day(8, 1, 2)],
  [day(6, 2, 2), day(5, 2, 2), day(6, 2, 2)],
  [day(5, 3, 2), day(4, 3, 2), day(5, 3, 2)],
  [day(4, 5, 2), day(3, 5, 2), day(4, 5, 2)],
  [day(3, 8, 2), day(2, 8, 2), day(3, 8, 2)],
  [day(2, 13, 2), day(2, 10, 2), day(2, 13, 2)],
  [day(2, 15, 2), day(2, 10, 2), day(1, 25)],
  [day(2, 12, 2), day(1, 20), '5km'],
];
export const RUNS_A_WEEK = 3;
export const firstRun = runWeeks[0][0] as RunDay;
export const runDays = runWeeks.flat();

/** The walk before and after the runs. */
export const WALK_MINUTES = 5;
export const GOAL_METERS = 5000;
/** A run counts when this much of its time was done. Otherwise it comes again. */
const ENOUGH = 0.8;
/** After so many days without a run, the member goes back one week, or to the start. */
export const BACK_A_WEEK_DAYS = 14;
export const FROM_START_DAYS = 28;

export const mainMinutes = ({ times, run, walk }: RunDay) => times * run + (times - 1) * walk;
export const minutesOfRun = (d: RunDay) => mainMinutes(d) + 2 * WALK_MINUTES;

/** Whether so many seconds, or meters for the last one, are enough for this run. */
export function isEnough(index: number, seconds: number, meters = 0): boolean {
  const planned = runDays[index];
  return planned === '5km' ? meters >= GOAL_METERS : seconds >= ENOUGH * minutesOfRun(planned) * 60;
}

export interface RunState {
  /** The run that comes now, from 0. */
  next: number;
  /** How many are behind the member on the way to 5 km. */
  behind: number;
  /** The last run was the 5 km. Then `next` is the first one, to begin again. */
  finished: boolean;
  /** Why it went back after a pause. */
  back: 'week' | 'start' | null;
  /** Why there is no run today. `opens` is the first day for one. */
  wait: { why: 'rest'; opens: string } | { why: 'easyWeeks'; week: number } | { why: 'tired' } | { why: 'easierWeek' } | null;
}

/** Where a member stands in the program, read from the saved workouts alone. Null for those who should not run. */
export function runState(profile: Profile, health: SavedHealth | null, training: Training): RunState | null {
  const { today } = training;
  const stage = stageOf(profile, health, training);
  if (!mayGoFaster(profile, health) || stage.senior) return null;

  const runs = training.workouts.filter((w) => w.performed_on <= today);
  const last = lastRun(runs);
  const finished = last?.index === runDays.length - 1;
  let next = !last || finished ? 0 : last.index + 1;
  let back: RunState['back'] = null;
  if (last && !finished) {
    if (last.date <= addDays(today, -FROM_START_DAYS)) [next, back] = [0, 'start'];
    else if (last.date <= addDays(today, -BACK_A_WEEK_DAYS)) [next, back] = [Math.max(0, Math.floor(next / RUNS_A_WEEK) - 1) * RUNS_A_WEEK, 'week'];
  }
  return { next, behind: finished ? runDays.length : next, finished, back, wait: waitOf(stage, runs, today) };
}

function waitOf(stage: ReturnType<typeof stageOf>, workouts: SavedWorkout[], today: string): RunState['wait'] {
  if (stage.easy || stage.gentle) return { why: 'easyWeeks', week: stage.week };
  if (stage.tired) return { why: 'tired' };
  if (stage.easierWeek) return { why: 'easierWeek' };
  // Any run counts here, also one that is not of the program.
  const days = [...new Set(workouts.filter((w) => w.exercises.some((e) => e.id === RUN_5K || e.id === 'activity-run')).map((w) => w.performed_on))].sort();
  const monday = weekStart(today);
  const afterRest = days.length ? addDays(days.at(-1)!, 2) : today;
  const full = days.filter((d) => d >= monday).length >= RUNS_A_WEEK;
  const opens = full && afterRest < addDays(monday, 7) ? addDays(monday, 7) : afterRest;
  return opens > today ? { why: 'rest', opens } : null;
}

function lastRun(workouts: SavedWorkout[]): { index: number; date: string } | undefined {
  for (const w of workouts) {
    for (const { id, run, sets } of w.exercises) {
      if (id === RUN_5K && run !== undefined && runDays[run] !== undefined && isEnough(run, sets[0]?.seconds ?? 0, sets[0]?.meters)) return { index: run, date: w.performed_on };
    }
  }
}

/** The minutes of the 5 km, when the last run was that one. */
export const goalSeconds = ({ workouts }: Training) =>
  workouts.flatMap((w) => w.exercises).find((e) => e.id === RUN_5K && e.run === runDays.length - 1 && isEnough(e.run, 0, e.sets[0]?.meters))?.sets[0].seconds;

/** The run in the address of the page, which counts from 1. Members may repeat earlier ones but not skip any. */
export function runNumber(text: string | null, { next }: RunState): number | null {
  const index = Number(text) - 1;
  return Number.isInteger(index) && index >= 0 && index <= next && runDays[index] !== '5km' ? index : null;
}

/** The first run of the week before, for members who found it hard. Null in the first week. */
export const weekBefore = (next: number) => (next < RUNS_A_WEEK ? null : (Math.floor(next / RUNS_A_WEEK) - 1) * RUNS_A_WEEK);

/** A run with its walks from start to end. */
export function runTimeline(planned: RunDay): Segment[] {
  const id = activityOf(RUN_5K)!.like;
  const walk = 'treadmillWalk';
  const segments: Segment[] = [{ part: 'warmUp', kind: 'step', id: walk, name: t('Nis me ecje'), how: t('Ec gjithnjë e më shpejt. Trupi ngrohet pak nga pak.'), seconds: WALK_MINUTES * 60, countdown: true }];
  for (let i = 1; i <= planned.times; i++) {
    segments.push({
      part: 'intervals', kind: 'step', id, pace: 'fast', name: t('Vrapo ngadalë'), how: t('Aq ngadalë sa të mund të flasësh. Nëse nuk mundesh, ec pak.'), seconds: planned.run * 60,
      ...(planned.times > 1 && { note: t('Vrapimi {number} nga {times}', { number: i, times: planned.times }) }),
    });
    if (i < planned.times) segments.push({ part: 'intervals', kind: 'step', id: walk, name: t('Ec'), how: t('Merr frymë dhe lësho supet.'), seconds: planned.walk * 60, countdown: true });
  }
  segments.push({ part: 'coolDown', kind: 'step', id: walk, name: t('Mbaro me ecje'), how: t('Ngadalëso pak nga pak, derisa të qetësohet frymëmarrja.'), seconds: WALK_MINUTES * 60 });
  return segments;
}

export const runName = () => workoutName(activityOf(RUN_5K)!.name);
