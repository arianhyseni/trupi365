import type { SavedHealth } from '../account/options';
import { t } from '../i18n';
import { addDays, formatDate, partsOf } from './date';
import type { OwnExercise } from './ownProgram';
import type { Phase } from './ownPlan';
import { suitsAll, type Template } from './ownTemplates';
import type { Stage } from './program';
import { weekStart } from './streak';

// Attempts follow the rules of the IPF for 2026: steps of 2.5 kg, the bar is never made lighter, and the best good lift of each kind counts.
// First attempts near 91% of the maximum and small steps after them do best in a study of real competitions: https://pmc.ncbi.nlm.nih.gov/articles/PMC9206735/

export type LiftId = 'squat' | 'bench' | 'deadlift';
export const liftIds: LiftId[] = ['squat', 'bench', 'deadlift'];
export const liftNames: Record<LiftId, string> = { squat: t('Ulje'), bench: t('Shtytje në stol'), deadlift: t('Ngritje nga toka') };

/** The lift from the floor is done in one of two ways. */
export type Style = 'deadlift' | 'sumoDeadlift';
export const exerciseOf = (lift: LiftId, style: Style): string => (lift === 'squat' ? 'barbellSquat' : lift === 'bench' ? 'bench' : style);

export interface Attempt {
  kg: number;
  /** Empty until the lift was tried. */
  good?: boolean;
}
export interface Competition {
  /** yyyy-mm-dd */
  held_on: string;
  attempts: Partial<Record<LiftId, Attempt[]>> & { style?: Style };
}

export const PLATE = 2.5;
const parts = [0.91, 0.96, 1.01];
const down = (kg: number) => Math.floor(kg / PLATE + 1e-9) * PLATE;

/** Three attempts from the maximum, each heavier than the one before. */
export function suggestedAttempts(max: number): Attempt[] {
  let before = 0;
  return parts.map((part) => {
    before = Math.max(before + PLATE, down(max * part));
    return { kg: before };
  });
}

/** One attempt changed. The ones after it are never lighter. */
export function withAttempt(attempts: Attempt[], at: number, change: Partial<Attempt>): Attempt[] {
  let before = 0;
  return attempts.map((a, i) => {
    const next = i === at ? { ...a, ...change } : a;
    // The same weight again is allowed after a miss, but never a lighter one.
    const least = i === 0 ? PLATE : attempts[i - 1].good === false ? before : before + PLATE;
    before = i <= at ? Math.max(next.kg, i === at ? least : 0) : Math.max(next.kg, least);
    return { ...next, kg: before };
  });
}

export const bestLift = (attempts: Attempt[] = []): number => Math.max(0, ...attempts.filter((a) => a.good).map((a) => a.kg));

/** The sum of the three. Null when one is missing, because then there is no total. */
export function totalOf(kgs: (number | null | undefined)[]): number | null {
  return kgs.length === 3 && kgs.every((kg) => kg) ? kgs.reduce<number>((sum, kg) => sum + kg!, 0) : null;
}

export const planWeeks = { least: 4, most: 12 };

const days = (from: string, to: string) => {
  const number = (iso: string) => { const { year, month, day } = partsOf(iso); return Date.UTC(year, month, day) / 86_400_000; };
  return number(to) - number(from);
};
/** Weeks until the competition, with this one and that one. */
export const weeksUntil = (today: string, date: string) => Math.round(days(weekStart(today), weekStart(date)) / 7) + 1;

/** Back from the competition: a light last week, heavy weeks before it, and the rest for work and strength. */
export function competitionPhases(weeks: number): Phase[] {
  const peak = weeks >= 8 ? 2 : 1;
  const free = weeks - 1 - peak;
  const easy = free >= 7 ? 1 : 0;
  const strength = Math.ceil((free - easy) / 2);
  const volume = free - easy - strength;
  return [
    { kind: 'muscle', weeks: volume, sets: 0, reps: [5, 5], percent: volume > 1 ? [-5, 2.5] : [0, 0] },
    ...(easy ? [{ kind: 'easy', weeks: 1, sets: -1, percent: [-10, -10] } satisfies Phase] : []),
    { kind: 'strength', weeks: strength, sets: 0, reps: [3, 3], percent: strength > 1 ? [5, 12.5] : [7.5, 7.5] },
    { kind: 'peak', weeks: peak, sets: -1, reps: [2, 2], percent: peak > 1 ? [12.5, 17.5] : [15, 15] },
    { kind: 'easy', weeks: 1, sets: -2, reps: [2, 2], percent: [-15, -15] },
  ];
}

const HEAVY = 75;
const LIGHT = 65;
const REST = 180;

/** The exercises that the plan has besides the three lifts. */
const others: OwnExercise[] = [
  { id: 'barbellRow', sets: 3, amount: [6, 8], rest: 120 },
  { id: 'plank', sets: 3, amount: [45], rest: 60 },
  { id: 'barbellOverheadPress', sets: 3, amount: [6, 8], rest: 120 },
  { id: 'latPulldown', sets: 3, amount: [8, 10], rest: 90 },
  { id: 'lyingLegCurl', sets: 3, amount: [8, 12], rest: 90 },
];
const other = (id: string) => others.find((e) => e.id === id)!;

/** Whether the member can train for a competition: experience, the lifts and the equipment. */
export const mayCompete = (stage: Stage, health: SavedHealth | null, style: Style) =>
  stage.level === 'advanced' && !stage.careful && suitsAll([...liftIds.map((l) => exerciseOf(l, style)), ...others.map((e) => e.id)], stage, health);

/** The plan until the competition. Null when it is too near. One that is far away begins later. */
export function competitionPlan(today: string, date: string, style: Style): (Template & { started_on: string }) | null {
  const weeks = Math.min(planWeeks.most, weeksUntil(today, date));
  if (weeks < planWeeks.least) return null;
  const lift = (id: LiftId, sets: number, percent: number): OwnExercise => ({ id: exerciseOf(id, style), sets, amount: [5, 5], rest: REST, rule: { kind: 'percent', percent } });
  return {
    name: t('Garë {date}', { date: formatDate(date) }),
    days: [
      { day: 0, name: '', exercises: [lift('squat', 4, HEAVY), lift('bench', 4, HEAVY), other('barbellRow'), other('plank')] },
      { day: 2, name: '', exercises: [lift('deadlift', 4, HEAVY), other('barbellOverheadPress'), other('latPulldown')] },
      { day: 4, name: '', exercises: [lift('bench', 4, LIGHT), lift('squat', 3, LIGHT), other('barbellRow'), other('lyingLegCurl')] },
    ],
    plan: { phases: competitionPhases(weeks) },
    started_on: addDays(weekStart(date), -7 * (weeks - 1)),
  };
}
