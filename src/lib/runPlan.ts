import type { Profile, SavedHealth } from '../account/options';
import { RUN_PLAN, activityOf } from '../data/activities';
import { workoutName } from '../data/plans';
import { t } from '../i18n';
import type { Segment } from './aerobics';
import { addDays } from './date';
import { stageOf } from './program';
import type { Training } from './progress';
import { mayTryFaster } from './restDay';
import type { SavedWorkout } from './training';

// The runs of the NHS plan Couch to 5K, and 5 km as the last goal. The trainer still has to check them.

/** The walk before and after every run, in minutes. */
export const WALK_MINUTES = 5;
export const RUNS_A_WEEK = 3;
/** At most this many runs in any seven days. */
const DAYS_OF_WEEK = 7;
/** Skipping a little still counts as done. */
const DONE_SHARE = 0.9;

/** Minutes of running and walking in turns. The first and the last are always running. */
type Turns = number[];
const again = (times: number, run: number, walk: number): Turns => Array.from({ length: times * 2 - 1 }, (_, i) => (i % 2 ? walk : run));
const same = (turns: Turns): Turns[] => Array.from({ length: RUNS_A_WEEK }, () => turns);

/** Nine weeks with three runs each. */
export const runWeeks: Turns[][] = [
  same(again(8, 1, 1.5)),
  same(again(6, 1.5, 2)),
  same([1.5, 1.5, 3, 3, 1.5, 1.5, 3]),
  same([3, 1.5, 5, 2.5, 3, 1.5, 5]),
  [again(3, 5, 3), again(2, 8, 5), [20]],
  [[5, 3, 8, 3, 5], again(2, 10, 3), [25]],
  same([25]),
  same([28]),
  same([30]),
];

/** The runs with a clock are counted from 1 to this one, over all weeks. */
export const LAST_RUN = runWeeks.length * RUNS_A_WEEK;
/** The step after them: 5 km at the member's own pace, without a clock. */
export const GOAL_STEP = LAST_RUN + 1;
export const GOAL_METERS = 5000;
/** The week and the run inside it, both from 1. */
export const placeOf = (step: number) => ({ week: Math.ceil(step / RUNS_A_WEEK), run: ((step - 1) % RUNS_A_WEEK) + 1 });
export const stepOf = (week: number, run: number) => (week - 1) * RUNS_A_WEEK + run;
export const turnsOf = (step: number): Turns => {
  const { week, run } = placeOf(step);
  return runWeeks[week - 1][run - 1];
};
const sum = (turns: Turns) => turns.reduce((all, minutes) => all + minutes, 0);
export const runMinutes = (step: number) => sum(turnsOf(step)) + 2 * WALK_MINUTES;
/** The longest piece without walking in a week. */
export const longestRun = (week: number) => Math.max(...runWeeks[week - 1].flatMap((turns) => turns.filter((_, i) => i % 2 === 0)));

export interface RunPlan {
  /** "easier": in an easier week, or after two hard workouts, there is nothing but rest. */
  status: 'ready' | 'rest' | 'easier';
  /** The last run that was finished, or 0. GOAL_STEP after the 5 km. */
  last: number;
  /** The run to do next. After the 5 km, they stay open to do again. */
  next: number;
  /** Day of the next run, as yyyy-mm-dd. */
  opens: string;
}

/** The last run of the program that was done to its end. After repeating a week, the member goes on from there. */
export const lastRun = (workouts: SavedWorkout[]) => workouts.flatMap((w) => w.exercises.flatMap((e) => (e.id === RUN_PLAN && e.step) || []))[0] ?? 0;

/** One day of rest after every run, and no more than three in seven days. Runs outside the program count too. */
function opensOn({ today, workouts }: Training): string {
  const days = [...new Set(workouts.filter((w) => w.performed_on <= today && w.exercises.some((e) => e.id === RUN_PLAN || e.id === 'activity-run')).map((w) => w.performed_on))].sort().reverse();
  const after = [days[0] && addDays(days[0], 2), days[RUNS_A_WEEK - 1] && addDays(days[RUNS_A_WEEK - 1], DAYS_OF_WEEK), today];
  return after.filter((day) => day !== undefined).sort().at(-1)!;
}

/** The time of the newest 5 km, in seconds. */
export const goalSeconds = (workouts: SavedWorkout[]) => workouts.flatMap((w) => w.exercises).find((e) => e.id === RUN_PLAN && e.step === GOAL_STEP)?.sets[0]?.seconds;

/** Where the member is in the program. Null when running is not for them. */
export function runPlan(profile: Profile, health: SavedHealth | null, training: Training): RunPlan | null {
  if (!mayTryFaster(profile, health, training)) return null;
  const { tired, easierWeek } = stageOf(profile, health, training);
  const last = lastRun(training.workouts);
  const opens = opensOn(training);
  return { status: tired || easierWeek ? 'easier' : opens > training.today ? 'rest' : 'ready', last, next: Math.min(last + 1, GOAL_STEP), opens };
}

/** Advanced members already run, so "Java ime" offers the program only to the others, or once they began it. */
export const isOffered = ({ level }: Pick<Profile, 'level'>, { last }: RunPlan) => level !== 'advanced' || last > 0;

/** The run in the address of the page, or null. Only those up to the next one are open, and the 5 km have no clock. */
export function askedRun(text: string | null, { next }: RunPlan): number | null {
  const step = Number(text);
  return Number.isInteger(step) && step >= 1 && step <= Math.min(next, LAST_RUN) ? step : null;
}

/** The whole time on the feet: a walk, the run with its pauses, and a walk. */
export function runTimeline(step: number): Segment[] {
  const turns = turnsOf(step);
  const times = Math.ceil(turns.length / 2);
  const walk = (part: Segment['part'], name: string, how: string, minutes: number, countdown?: true): Segment => ({ part, kind: 'step', name, how, seconds: minutes * 60, ...(countdown && { countdown }) });
  return [
    walk('warmUp', t('Ec për ngrohje'), t('Nis lirshëm dhe shpejto pak nga pak.'), WALK_MINUTES, true),
    ...turns.map((minutes, i): Segment => (i % 2
      ? walk('intervals', t('Ec'), t('Vazhdo të ecësh dhe merr frymë qetë.'), minutes, true)
      : { ...walk('intervals', t('Vrapo ngadalë'), t('Aq ngadalë sa të mund të flasësh.'), minutes), pace: 'fast', ...(times > 1 && { note: t('Hera {number} nga {times}', { number: i / 2 + 1, times }) }) })),
    walk('coolDown', t('Ec për qetësim'), t('Ngadalëso pak nga pak, derisa të qetësohet frymëmarrja.'), WALK_MINUTES),
  ];
}

/** Whether the run was really done, from the seconds spent on it. */
export const isRunDone = (step: number, seconds: number) => seconds >= sum(turnsOf(step)) * 60 * DONE_SHARE;

/** 3 or 1:30. The only parts of a minute are halves. */
export const clock = (minutes: number) => (Number.isInteger(minutes) ? String(minutes) : `${Math.floor(minutes)}:30`);
const long = (minutes: number) => `${clock(minutes)}\u00a0min`;
const range = (all: number[]) => [...new Set([Math.min(...all), Math.max(...all)])].map(long).join(' – ');

/** The run in one or two sentences. */
export function runText(step: number): string {
  const turns = turnsOf(step);
  if (turns.length === 1) return t('Vrapo {time} pa ndalur.', { time: long(turns[0]) });
  const [runs, walks] = [turns.filter((_, i) => i % 2 === 0), turns.filter((_, i) => i % 2)];
  const equal = runs.every((minutes) => minutes === runs[0]);
  return `${equal ? t('Vrapo {times} herë nga {time}.', { times: runs.length, time: long(runs[0]) }) : t('Vrapo {times} herë: {all}.', { times: runs.length, all: runs.map(long).join(', ') })} ${t('Mes tyre ec {time}.', { time: range(walks) })}`;
}

export const runPlanName = () => workoutName(activityOf(RUN_PLAN)!.name);
