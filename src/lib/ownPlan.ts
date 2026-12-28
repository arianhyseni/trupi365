import type { Range } from '../data/fitnessProgram';
import { levelOrder } from '../data/startTest';
import type { Level } from '../account/options';
import { t } from '../i18n';
import { partsOf } from './date';
import type { Stage } from './program';
import { weekStart } from './streak';

// The numbers in this file, in ownRules.ts, powerlifting.ts and ownTemplates.ts are Claude's draft for the trainer.

export type PhaseKind = 'base' | 'muscle' | 'strength' | 'peak' | 'easy';

/** Some weeks of a plan that are trained the same way. */
export interface Phase {
  kind: PhaseKind;
  weeks: number;
  /** Added to the sets of every exercise. */
  sets: number;
  /** Repetitions for the main lifts. Without them, the program's own stay. */
  reps?: Range;
  /** Added to the percentages of the program, in the first and in the last week. */
  percent?: readonly [number, number];
}

export interface OwnPlan {
  /** In their order. Empty repeats the same week. */
  phases: Phase[];
  /** Workouts with the same name take turns on the training days, also from one week to the next. */
  turns?: true;
}

export const phaseNames: Record<PhaseKind, string> = { base: t('Përgatitje'), muscle: t('Muskuj'), strength: t('Forcë'), peak: t('Kulm'), easy: t('Javë e lehtë') };

/** What a new phase starts with, and from which level it is offered. */
export const phaseKinds: Record<PhaseKind, { from: Level; start: Omit<Phase, 'kind'> }> = {
  base: { from: 'beginner', start: { weeks: 4, sets: 0, reps: [10, 15], percent: [-15, -10] } },
  muscle: { from: 'beginner', start: { weeks: 4, sets: 0, reps: [8, 12], percent: [-10, -5] } },
  strength: { from: 'middle', start: { weeks: 4, sets: 0, reps: [5, 6], percent: [0, 7.5] } },
  peak: { from: 'advanced', start: { weeks: 2, sets: -1, reps: [2, 3], percent: [10, 15] } },
  easy: { from: 'beginner', start: { weeks: 1, sets: -1, percent: [-15, -15] } },
};
export const phaseLimits = { weeks: [1, 8, 1], sets: [-3, 3, 1], reps: [1, 20, 1], percent: [-40, 25, 2.5] } as const;
export const MOST_PHASES = 8;
/** Careful members never get fewer repetitions than this from a phase. */
const CAREFUL_REPS = 8;
/** More weeks than this without an easy one are worth a word. */
const MOST_HARD_WEEKS = 6;

const has = (level: Level, from: Level) => levelOrder.indexOf(level) >= levelOrder.indexOf(from);

/** Members who start gently, from 65 or with a doctor's yes only get phases without heavy weights. */
export const offersPhase = (kind: PhaseKind, { level, careful }: Pick<Stage, 'level' | 'careful'>) =>
  has(level, phaseKinds[kind].from) && !(careful && (kind === 'strength' || kind === 'peak'));

export const newPhase = (kind: PhaseKind): Phase => ({ kind, ...phaseKinds[kind].start });

/** Ready plans, as the kinds of their phases. */
export const readyPlans: { id: string; name: string; phases: Phase[] }[] = [
  { id: 'sets', name: t('Më shumë seri hap pas hapi'), phases: [{ kind: 'muscle', weeks: 2, sets: 0 }, { kind: 'muscle', weeks: 2, sets: 1 }, { kind: 'easy', weeks: 1, sets: -1 }] },
  { id: 'base', name: t('Nis lehtë, pastaj muskuj'), phases: [newPhase('base'), newPhase('muscle'), newPhase('easy')] },
  { id: 'strength', name: t('Muskuj, pastaj forcë'), phases: [newPhase('muscle'), newPhase('easy'), newPhase('strength'), newPhase('easy')] },
];

export const weeksOf = (phases: Phase[]) => phases.reduce((sum, p) => sum + p.weeks, 0);

export interface PlanWeek {
  /** From 1. */
  week: number;
  weeks: number;
  phase: Phase;
  /** Its place in the plan, from 0. */
  at: number;
  /** The week of the phase, from 0. */
  inPhase: number;
}

const dayNumber = (iso: string) => { const { year, month, day } = partsOf(iso); return Date.UTC(year, month, day) / 86_400_000; };

/** Where the member stands in their plan. Null without phases, 'over' after the last week. A plan that starts later shows its first week. */
export function planWeekOf(plan: OwnPlan | null | undefined, started_on: string | null | undefined, today: string): PlanWeek | 'over' | null {
  if (!plan?.phases.length) return null;
  const weeks = weeksOf(plan.phases);
  const passed = Math.max(0, Math.round((dayNumber(weekStart(today)) - dayNumber(weekStart(started_on ?? today))) / 7));
  if (passed >= weeks) return 'over';
  let before = 0;
  const at = plan.phases.findIndex((p) => { if (passed < before + p.weeks) return true; before += p.weeks; return false; });
  return { week: passed + 1, weeks, phase: plan.phases[at], at, inPhase: passed - before };
}

/** What a phase adds to the percentages in this week. The steps are half a percent. */
export function percentIn({ percent, weeks }: Phase, inPhase: number): number {
  if (!percent) return 0;
  const [from, to] = percent;
  return Math.round((weeks > 1 ? from + ((to - from) * inPhase) / (weeks - 1) : from) * 2) / 2;
}

/** The repetitions of a phase, unless they are too few for this member. */
export const repsIn = ({ reps }: Phase, careful: boolean): Range | undefined => (reps && careful && reps[0] < CAREFUL_REPS ? undefined : reps);
export const setsIn = ({ sets }: Phase, careful: boolean): number => (careful ? Math.min(0, sets) : sets);

/** Weeks in a row without an easy one, when they are too many. */
export function longWithoutRest(phases: Phase[]): number | null {
  let row = 0;
  let longest = 0;
  for (const { kind, weeks } of phases) {
    row = kind === 'easy' ? 0 : row + weeks;
    longest = Math.max(longest, row);
  }
  return longest > MOST_HARD_WEEKS ? longest : null;
}

/** Reads a saved plan. Phases of a kind that the site no longer has are dropped. */
export function readPlan(value: unknown): OwnPlan | null {
  if (!value || typeof value !== 'object' || !Array.isArray((value as OwnPlan).phases)) return null;
  const { phases, turns } = value as OwnPlan;
  const known = phases.filter((p) => p.kind in phaseKinds && p.weeks > 0);
  return known.length || turns ? { phases: known, ...(turns && { turns }) } : null;
}
