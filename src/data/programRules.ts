import { goals, type Goal, type Level } from '../account/options';
import { t } from '../i18n';
import { cardio, holdSeconds, weeklySets, weightDoses, type Range } from './fitnessProgram';

/** One number of the programs that can be changed from the admin panel, or a range of repetitions. */
export interface Rule {
  label: string;
  unit: string;
  /** Inside these limits every member still gets a full program that fits their minutes, see programChanges.test.ts. */
  min: number;
  max: number;
  read: () => number | Range;
  write: (value: number | Range) => void;
}

// Ages from 65, pain, pregnancy and the weeks after a birth are left out on purpose. They are only changed in the code.
type Who = Exclude<Goal, 'swim'> | 'beginner';
const limits: Record<Who, { rest: Range; reps: Range; sets: Range }> = {
  beginner: { rest: [45, 90], reps: [8, 15], sets: [4, 10] },
  fitness: { rest: [45, 120], reps: [6, 15], sets: [4, 14] },
  weight: { rest: [30, 90], reps: [8, 20], sets: [4, 14] },
  strength: { rest: [90, 180], reps: [3, 8], sets: [4, 16] },
  muscle: { rest: [60, 150], reps: [6, 15], sets: [6, 20] },
};

const nameOf = (who: Who) => (who === 'beginner' ? t('Fillestar') : goals.find((g) => g.value === who)!.label);
const levelName: Record<Level, string> = { beginner: t('Fillestar'), middle: t('Mesatar'), advanced: t('I avancuar') };
const number = (label: string, unit: string, [min, max]: Range, read: () => number, write: (value: number) => void): Rule => ({ label, unit, min, max, read, write: (value) => write(value as number) });

export const programRules: Record<string, Rule> = Object.fromEntries([
  ...(Object.keys(limits) as Who[]).flatMap((who): [string, Rule][] => [
    [`rest.${who}`, number(`${t('Pushimi mes serive')}: ${nameOf(who)}`, 's', limits[who].rest, () => weightDoses[who].rest, (n) => { weightDoses[who].rest = n; })],
    [`reps.${who}`, {
      label: `${t('Përsëritjet me peshë')}: ${nameOf(who)}`, unit: '', min: limits[who].reps[0], max: limits[who].reps[1],
      read: () => weightDoses[who].reps, write: (range) => { weightDoses[who].reps = range as Range; },
    }],
    [`sets.${who}`, number(`${t('Seri në javë për çdo muskul të madh')}: ${nameOf(who)}`, '', limits[who].sets, () => weeklySets[who], (n) => { weeklySets[who] = n; })],
  ]),
  ['sets.muscleAdvanced', number(`${t('Seri në javë për çdo muskul të madh')}: ${nameOf('muscle')}, ${levelName.advanced}`, '', [8, 24], () => weeklySets.muscleAdvanced, (n) => { weeklySets.muscleAdvanced = n; })],
  ...(Object.keys(levelName) as Level[]).map((level): [string, Rule] =>
    [`hold.${level}`, number(`${t('Sekondat e mbajtjes, si te dërrasa')}: ${levelName[level]}`, 's', [10, 60], () => holdSeconds[level], (n) => { holdSeconds[level] = n; })]),
  ['cardio.start', number(t('Ecja në javën e parë, për rënie në peshë'), 'min', [30, 120], () => cardio.start, (n) => { cardio.start = n; })],
  ['cardio.more', number(t('Sa minuta ecje shtohen çdo javë'), 'min', [5, 30], () => cardio.more, (n) => { cardio.more = n; })],
  ['cardio.goal', number(t('Synimi i ecjes në javë'), 'min', [120, 200], () => cardio.goal, (n) => { cardio.goal = n; })],
]);

/** Whether the panel and the programs accept this number, or these two. */
export function fitsRule(rule: Rule, value: unknown): value is number | Range {
  const ok = (n: unknown) => Number.isInteger(n) && (n as number) >= rule.min && (n as number) <= rule.max;
  if (typeof rule.read() === 'number') return ok(value);
  return Array.isArray(value) && value.length === 2 && value.every(ok) && value[0] <= value[1];
}

/** "3 min", "90 s", "8–12". */
export function ruleText({ unit }: Rule, value: number | Range): string {
  if (typeof value !== 'number') return value.join('–');
  if (unit === 's' && value >= 60 && value % 60 === 0) return `${value / 60}\u00a0min`;
  return unit ? `${value}\u00a0${unit}` : String(value);
}
