import type { Minutes, SoreArea } from '../account/options';
import {
  BEGINNER_ROUNDS, EASY_WORK, MORE_WORK, MOVE_SECONDS, ROUND_REST, efforts, hiitParts, jumpRows, moves, rows, warmUpSteps, workSeconds,
  type HiitParts, type Move, type MoveId,
} from '../data/hiitProgram';
import { CHANGE_WEEKS, SLOW_SPEED, STEP_BEATS, WARM_UP_SPEED, lowSteps } from '../data/aerobicsProgram';
import { SPREAD, beatsToSeconds, floorFor, floorSegments, mayJump, setbacks, stretchSegments, type Segment } from './aerobics';
import { buildFitnessProgram, stageOf, type ProgramItem, type ProgramWorkout, type Stage } from './program';
import { EASY_WEEKS, type Training } from './progress';
import { t } from '../i18n';

type Member = Parameters<typeof mayJump>[0];
type Health = NonNullable<Parameters<typeof stageOf>[1]>;

export interface HiitClass {
  jumps: boolean;
  minutes: number;
  parts: HiitParts;
  /** Seconds of work and of rest for each move. */
  work: number;
  rest: number;
  /** How hard it should feel, from 1 to 10. */
  effort: string;
  /** The rounds in order. */
  rounds: MoveId[][];
  floor: ProgramItem[];
}

export type HiitProgram =
  | { status: 'ready'; stage: Stage; /** The first weeks, before the hard intervals. */ base: boolean; class: HiitClass; /** Null when the member should not jump. */ jumps: HiitClass | null; /** For the days without HIIT. Empty when pain rules it out. */ strength: ProgramWorkout[] }
  | { status: 'doctor' | 'pregnancy' | 'pain' };

/** Two HIIT days a week, whatever the member chose. */
export const HIIT_DAYS = 2;

export function buildHiitProgram(profile: Member, health: Health | null, training: Training): HiitProgram {
  if (health?.pregnancy) return { status: 'pregnancy' };
  if (health?.needs_doctor && !health.doctor_agreed) return { status: 'doctor' };
  const stage = stageOf(profile, health, training);
  // Intervals stay gentle for the whole year after a birth, not only for the first weeks of the program.
  const own: Stage = { ...stage, afterBirth: health?.recent_birth === true };
  const suiting = rows.map((row) => row.filter((id) => suits(id, own)));
  // Cardio alone is not a round.
  if (suiting.slice(0, 3).every((row) => !row.length)) return { status: 'pain' };
  const base = stage.week <= EASY_WEEKS && stage.level === 'beginner';
  return {
    status: 'ready', stage, base,
    class: classFor(own, suiting, base, false),
    jumps: mayJump(profile, stage) && !own.afterBirth ? classFor(own, suiting, base, true) : null,
    strength: strengthFor(profile, health, training, stage.week),
  };
}

/** The strength workouts of the other days. With one day, the two workouts take turns. */
function strengthFor(profile: Member, health: Health | null, training: Training, week: number): ProgramWorkout[] {
  const days = profile.days_per_week - HIIT_DAYS;
  const program = days > 0 ? buildFitnessProgram({ ...profile, days_per_week: 2, split: null }, health, training) : null;
  if (program?.status !== 'ready') return [];
  return days === 1 ? [program.workouts[(week - 1) % 2]] : program.workouts;
}

const beginnersPushUp: MoveId = 'kneePushUp';

function suits(id: MoveId, { level, sore, senior, afterBirth, push_start }: Pick<Stage, 'level' | 'sore' | 'senior' | 'afterBirth' | 'push_start'>): boolean {
  const { avoid, notForSeniors, notAfterBirth }: Move = moves[id];
  if ((avoid as SoreArea[]).some((area) => sore.includes(area))) return false;
  if ((senior && notForSeniors) || (afterBirth && notAfterBirth)) return false;
  // Everyone gets one kind of push-up, and one kind of opposite arm and leg.
  const full = !senior && (push_start ? push_start === 'full' : level !== 'beginner');
  if (id === 'pushUp') return full;
  if (id === beginnersPushUp) return !full;
  if (id === 'upDownPlank') return level !== 'beginner';
  if (id === 'deadBug') return !suits('birdDog', { level, sore, senior, afterBirth });
  return true;
}

function classFor(stage: Stage, suiting: MoveId[][], base: boolean, jumps: boolean): HiitClass {
  const { level, minutes: chosen, week, senior, training, program_from, trained_lately, afterBirth } = stage;
  const block = Math.floor((week - 1) / CHANGE_WEEKS);
  const progress = block - setbacks(training, program_from, true);
  const parts = { ...hiitParts[chosen as Minutes] };
  const all = parts.rounds;

  // First more rounds, then more work and less rest.
  const beginner = level === 'beginner';
  const fromRounds = beginner ? Math.min(BEGINNER_ROUNDS, all) : all;
  parts.rounds = Math.min(all, Math.max(1, fromRounds + (beginner ? progress : Math.min(0, progress))));
  if (afterBirth) parts.rounds = Math.min(parts.rounds, BEGINNER_ROUNDS);
  // Coming back from a break, one round less.
  if (stage.returning) parts.rounds = Math.max(1, parts.rounds - 1);
  // The easy weeks come before the first extra seconds.
  const easyBlocks = beginner || trained_lately === false || stage.easy ? EASY_WEEKS / CHANGE_WEEKS : 0;
  const steps = Math.max(0, progress - Math.max(easyBlocks, all - fromRounds));
  const [least, most] = workSeconds[level];
  const work = base || senior ? EASY_WORK : Math.min(most, least + MORE_WORK * steps);

  const [first, second] = roundsFor(stage, suiting, block, jumps);
  const floor = parts.floor ? floorFor(stage, parts.floor) : [];
  if (!floor.length) parts.floor = 0;
  return {
    jumps, parts, work, floor, rest: MOVE_SECONDS - work,
    minutes: parts.warmUp + intervalMinutes(parts.rounds) + parts.floor + parts.coolDown,
    effort: efforts[base || senior ? 'easy' : level],
    rounds: Array.from({ length: parts.rounds }, (_, i) => (i % 2 ? second : first)),
  };
}

/** The hard part, with the rest between rounds. */
export const intervalMinutes = (rounds: number) => (rounds * rows.length * MOVE_SECONDS + (rounds - 1) * ROUND_REST) / 60;

/** Two different rounds that take turns. The member number chooses them. */
function roundsFor({ member_number }: Stage, suiting: MoveId[][], block: number, jumps: boolean): [MoveId[], MoveId[]] {
  let left = member_number * SPREAD;
  const digit = (choices: number) => { const n = left % choices; left = Math.floor(left / choices); return n; };
  const cardio = suiting[rows.length - 1];
  const pairs = suiting.map((row, r) => {
    if (!row.length) return null;
    // Every two weeks, two of the four rows move on.
    const changes = r % 2 ? Math.floor(block / 2) : Math.ceil(block / 2);
    const others = [...row];
    const [a] = others.splice(digit(row.length), 1);
    if (!others.length) return [a, a];
    const [b] = others.splice(digit(others.length), 1);
    const order = [a, b, ...others];
    return [order[changes % order.length], order[(changes + 1) % order.length]];
  });
  const round = (n: 0 | 1) => {
    const used = pairs.flatMap((pair) => (pair ? [pair[n]] : []));
    // A row that pain rules out gets another cardio move or, when there is none left, another move of the round.
    const spare = [...cardio, ...suiting.flat()].filter((id) => !used.includes(id));
    return pairs.map((pair) => pair?.[n] ?? spare.shift() ?? used[0]);
  };
  const result: [MoveId[], MoveId[]] = [round(0), round(1)];
  if (jumps) {
    const [legs, upper, , fast] = jumpRows;
    const at = digit(fast.length) + block;
    result[0][0] = legs[(digit(legs.length) + block) % legs.length];
    if (suitsJump(upper[0], suiting)) result[1][1] = upper[0];
    result.forEach((moves, i) => { moves[3] = fast[(at + i) % fast.length]; });
  }
  return result;
}

/** Burpees load the arms, so they need someone who also gets push-ups. */
const suitsJump = (id: MoveId, suiting: MoveId[][]) => id === 'burpee' && suiting[1].includes('pushUp');

/** Long enough to get warm without changing all the time. */
const WARM_UP_BEATS = 8 * STEP_BEATS;
/** Each move of the first round, slowly, at the end of the warm-up. */
const TRY_SECONDS = 15;

/** The whole class, one segment after another. */
export function hiitTimeline({ parts, work, rest, rounds, floor }: HiitClass): Segment[] {
  const segments: Segment[] = [];
  const easyStep = (part: Segment['part'], id: keyof typeof lowSteps, seconds: number, speed: number) =>
    segments.push({ part, kind: 'step', id, name: lowSteps[id].name, how: lowSteps[id].how, seconds, speed });

  const warmStep = beatsToSeconds(WARM_UP_BEATS, WARM_UP_SPEED);
  const steps = Math.round((parts.warmUp * 60 - rounds[0].length * TRY_SECONDS) / warmStep);
  for (let i = 0; i < steps; i++) easyStep('warmUp', warmUpSteps[i % warmUpSteps.length], warmStep, WARM_UP_SPEED);
  rounds[0].forEach((id) => segments.push({ part: 'warmUp', kind: 'exercise', id, name: moves[id].name, how: moves[id].how, seconds: TRY_SECONDS, note: t('Provoje ngadalë, pa kërcyer.') }));

  rounds.forEach((round, number) => {
    const note = t('Rrethi {number} nga {rounds}', { number: number + 1, rounds: rounds.length });
    round.forEach((id, at) => {
      const { name, how } = moves[id];
      // The first move also needs a moment to get ready.
      if (!number && !at) segments.push({ part: 'intervals', kind: 'rest', name: t('Përgatitu'), how: t('Pastaj: {name}', { name }), seconds: 10, countdown: true, combination: { number, at }, note });
      segments.push({ part: 'intervals', kind: 'exercise', id, name, how, seconds: work, combination: { number, at }, note });
      const next = round[at + 1] ?? rounds[number + 1]?.[0];
      if (!next) return;
      const between = at === round.length - 1;
      segments.push({
        part: 'intervals', kind: 'rest', name: t('Pushim'), how: t('Pastaj: {name}', { name: moves[next].name }), seconds: rest + (between ? ROUND_REST : 0), countdown: true,
        combination: between ? { number: number + 1, at: 0 } : { number, at: at + 1 },
        note: between ? t('Rrethi {number} nga {rounds}', { number: number + 2, rounds: rounds.length }) : note,
      });
    });
  });

  // The pulse comes down on the feet first. This also takes the time of the last rest.
  const march = beatsToSeconds(WARM_UP_BEATS, SLOW_SPEED);
  const marches = Math.max(1, Math.round((parts.coolDown * 60) / 3 / march));
  for (let i = 0; i < marches; i++) easyStep('coolDown', 'march', march, SLOW_SPEED);
  segments.push(...floorSegments(floor));
  const onFloor = segments.reduce((sum, s) => sum + (s.part === 'floor' ? s.seconds : 0), 0);
  segments.push(...stretchSegments((parts.coolDown + parts.floor) * 60 - onFloor - marches * march));
  return segments;
}
