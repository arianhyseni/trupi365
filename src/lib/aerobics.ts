import type { Profile, ProgramEdit } from '../account/options';
import {
  CHANGE_WEEKS, COMBINATION_MINUTES, COMBINATION_STEPS, FLOOR_REST, MORE_MINUTES, MORE_SPEED, MOST_FLOOR_SETS, SHORT_STRETCH_SECONDS, SLOW_SPEED, START_MINUTES, STEP_BEATS, STRETCH_SECONDS, WARM_UP_SPEED,
  GET_READY_SECONDS, classParts, combinationCount, floorExercises, highSteps, lowSteps, shortStretches, speeds, steps, stretches,
  type ClassMinutes, type HighStepId, type LowStepId, type Parts, type StepId,
} from '../data/aerobicsProgram';
import { LOW_IMPACT_BMI, cardio, programExercises, seniorRest, slotChoices } from '../data/fitnessProgram';
import type { DaysPerWeek } from '../data/plans';
import { amountText, secondsFor, stageOf, suits, withDose, type ProgramItem, type Stage, walkingPace } from './program';
import type { Training } from './progress';
import { isClass } from './training';
import { t } from '../i18n';

type Member = Parameters<typeof stageOf>[0] & Pick<Profile, 'height_cm' | 'weight_kg'> & Partial<Pick<Profile, 'program_edits'>>;
type Health = NonNullable<Parameters<typeof stageOf>[1]>;

export interface AerobicsClass {
  hiLo: boolean;
  minutes: ClassMinutes;
  parts: Parts;
  /** Beats a minute. */
  speed: number;
  /** The member knows the steps by now, so they do them bigger. */
  bigger: boolean;
  combinations: StepId[][];
  floor: ProgramItem[];
}

export type AerobicsProgram =
  | { status: 'ready'; stage: Stage; class: AerobicsClass; /** Null when the member should not jump. */ hiLo: AerobicsClass | null }
  | { status: 'doctor' }
  | { status: 'pregnancy' };

/** Three classes a week are enough. The fourth day is for walking. */
export const classDays = (days: DaysPerWeek) => Math.min(days, 3);
/** The day of the week, counted in training days, that is for walking. */
export const WALK_DAY = 1;

export function buildAerobicsProgram(profile: Member, health: Health | null, training: Training): AerobicsProgram {
  if (health?.pregnancy) return { status: 'pregnancy' };
  if (health?.needs_doctor && !health.doctor_agreed) return { status: 'doctor' };
  const stage = stageOf(profile, health, training);
  return { status: 'ready', stage, class: withFloorEdits(classFor(stage, false)), hiLo: mayJump(profile, stage) ? withFloorEdits(classFor(stage, true)) : null };

  function withFloorEdits(lesson: AerobicsClass): AerobicsClass {
    return { ...lesson, floor: editedFloor(lesson.floor, profile.program_edits ?? [], stage) };
  }
}

/** Jumps need regular training, joints without pain, an age under 65 and a BMI under 30. */
export function mayJump({ birth_year, trained_lately, height_cm, weight_kg }: Member, { level, sore, senior }: Stage): boolean {
  if (level !== 'advanced' || !trained_lately || birth_year === null || senior) return false;
  if (sore.some((area) => ['knees', 'hips', 'ankles', 'back'].includes(area))) return false;
  return height_cm === null || weight_kg === null || weight_kg / (height_cm / 100) ** 2 < LOW_IMPACT_BMI;
}

/** What a finished HIIT class is saved as. */
export const HIIT = 'hiit';

/** The number of times two classes of a sport in a row were hard. Each class counts once. */
export function setbacks({ today, workouts }: Training, from: string, hiit = false): number {
  const classes = workouts.filter((w) => w.performed_on >= from && w.performed_on <= today && w.feeling && isClass(w) && w.exercises.some((e) => e.id === HIIT) === hiit).reverse();
  let count = 0;
  let hardBefore = false;
  for (const { feeling } of classes) {
    const hard = feeling === 'hard';
    if (hard && hardBefore) { count++; hardBefore = false; } else hardBefore = hard;
  }
  return count;
}

function classFor(stage: Stage, hiLo: boolean): AerobicsClass {
  const { level, minutes: chosen, week, senior, afterBirth, goal, training, program_from } = stage;
  const block = Math.floor((week - 1) / CHANGE_WEEKS);
  // First more minutes, then bigger steps, and speed last.
  // Coming back from a break, the class is as short and slow as it gets.
  const progress = stage.returning ? -1 : Math.max(-1, block - setbacks(training, program_from));
  const beginner = level === 'beginner';
  const minutesToAdd = beginner ? Math.max(0, chosen - START_MINUTES) / MORE_MINUTES : 0;
  let minutes: number = chosen;
  if (beginner && chosen >= START_MINUTES) minutes = Math.min(chosen, START_MINUTES + MORE_MINUTES * progress);
  if (afterBirth) minutes = Math.min(minutes, START_MINUTES);
  const beyond = progress - minutesToAdd;
  const [slow, fast] = speeds[hiLo ? 'hiLo' : senior ? 'senior' : level];

  const parts = { ...classParts[minutes as ClassMinutes] };
  const move = (share: number) => { parts.floor -= share; parts.aerobics += share; };
  if (goal === 'weight') move(Math.floor(parts.floor / 2));
  const floor = floorFor(stage, parts.floor);
  if (!floor.length) move(parts.floor);

  const count = Math.max(1, Math.min(combinationCount[level], Math.floor(parts.aerobics / COMBINATION_MINUTES)));
  return {
    hiLo, minutes: minutes as ClassMinutes, parts, floor,
    speed: Math.min(fast, slow + MORE_SPEED * Math.max(0, beyond - 1)),
    bigger: beyond >= 1,
    combinations: combinations(stage, block, count, hiLo),
  };
}

/** Shares no factor with the numbers of choices, so members with neighbouring numbers get very different classes, and never the same. */
export const SPREAD = 1_000_003;

/** A number that looks random but is always the same for the same input. */
function mix(...numbers: number[]): number {
  let h = 2166136261;
  for (const n of numbers) for (const part of [n & 0xffff, Math.floor(n / 0x10000) & 0xffff]) {
    h = Math.imul(h ^ part, 16777619);
    h ^= h >>> 13;
  }
  return h >>> 0;
}

/** All `items` in an order that belongs to one number. The first four differ for as many numbers as there are combinations. */
function shuffled<T>(items: readonly T[], number: number): T[] {
  let rest = number * SPREAD;
  const left = [...items];
  return items.map(() => {
    const [next] = left.splice(rest % left.length, 1);
    rest = Math.floor(rest / (left.length + 1));
    return next;
  });
}

function combinations({ member_number, sore, afterBirth }: Stage, block: number, count: number, hiLo: boolean): StepId[][] {
  const onlyGentle = afterBirth || sore.some((area) => ['knees', 'hips', 'ankles'].includes(area));
  const pool = (Object.keys(lowSteps) as LowStepId[]).filter((id) => !onlyGentle || lowSteps[id].gentle);
  const order = shuffled(pool, member_number);
  const jumps = shuffled(Object.keys(highSteps) as HighStepId[], member_number);
  return Array.from({ length: count }, (_, c) => {
    const steps: StepId[] = Array.from({ length: COMBINATION_STEPS }, (_, i) => order[(c * COMBINATION_STEPS + i) % order.length]);
    // Every change keeps two steps, so the member goes from known to new.
    for (let b = 1; b <= block; b++) {
      for (const at of b % 2 ? [2, 3] : [0, 1]) {
        const free = pool.filter((id) => !steps.includes(id));
        steps[at] = free[mix(member_number, c, b, at) % free.length];
      }
    }
    if (hiLo) for (const [i, at] of [1, 3].entries()) steps[at] = jumps[(2 * c + block + i) % jumps.length];
    return steps;
  });
}

/** As many floor exercises as fit, then more sets of them, one at a time, until the minutes are full. */
export function floorFor(stage: Stage, minutes: number): ProgramItem[] {
  const seconds = minutes * 60;
  const total = (items: ProgramItem[]) => items.reduce((sum, item) => sum + secondsFor(item), 0);
  const all = shuffled(floorExercises.filter((id) => suits(id, stage)), stage.member_number)
    .map((id) => ({ ...withDose({ id, slot: 'brace' }, 1, stage), rest: stage.senior ? seniorRest.other : FLOOR_REST }));
  let items: ProgramItem[] = [];
  for (const item of all) if (total([...items, item]) <= seconds) items.push(item);
  for (let sets = 2; sets <= MOST_FLOOR_SETS; sets++) {
    for (const { id } of items) {
      const more = items.map((item) => (item.id === id && item.sets === sets - 1 ? { ...item, sets } : item));
      if (total(more) <= seconds) items = more;
    }
  }
  return items;
}

/** The floor exercises that can take the place of one in this class. */
export const floorChoices = ({ slot, sets, rest }: Pick<ProgramItem, 'slot' | 'sets' | 'rest'>, used: string[], stage: Stage): ProgramItem[] =>
  [...new Set([...floorExercises, ...slotChoices.brace])].filter((id) => suits(id, stage) && !used.includes(id)).map((id) => ({ ...withDose({ id, slot }, sets, stage), rest }));

/** What the edits of the program call the floor part, with and without jumps. */
export const FLOOR = 'aerobics';

/** The floor part with the exercises the member chose. */
function editedFloor(floor: ProgramItem[], edits: ProgramEdit[], stage: Stage): ProgramItem[] {
  const items = [...floor];
  for (const edit of edits) {
    if (edit.workout !== FLOOR || !('at' in edit)) continue;
    const at = edit.at[1];
    const chosen = items[at] && floorChoices(items[at], items.map((item) => item.id), stage).find(({ id }) => id === edit.to);
    if (chosen) items[at] = chosen;
  }
  return items;
}

/** One thing to do in a class, from start to end. */
export interface Segment {
  part: keyof Parts | 'intervals';
  seconds: number;
  kind: 'step' | 'exercise' | 'rest' | 'stretch';
  /** The step or exercise, for its figure. */
  id?: string;
  /** Another figure than the one of the id. */
  figure?: string;
  /** The figure shows the other side of the body. */
  otherSide?: true;
  name: string;
  how: string;
  /** Beats a minute. Without it, there is no beat. */
  speed?: number;
  /** Beeps in the last seconds, before the next work. */
  countdown?: true;
  /** A faster piece of a walk stands out on the screen. */
  pace?: 'fast';
  /** The combination or round it belongs to, and its place in it. */
  combination?: { number: number; at: number; joined?: boolean };
  /** What this part of the class is for. */
  note?: string;
}

/** Calm floor exercises, one set of each in turn. */
export function floorSegments(floor: ProgramItem[]): Segment[] {
  const segments: Segment[] = [];
  if (floor.length) segments.push({ part: 'floor', kind: 'rest', name: t('Pushim'), how: t('Merr frymë dhe shtroje tapetin.'), seconds: GET_READY_SECONDS });
  for (let set = 0; set < MOST_FLOOR_SETS; set++) for (const item of floor.filter((e) => e.sets > set)) {
    const { name } = programExercises[item.id];
    const amount = item.unit === 'reps' ? t('{amount} përsëritje', { amount: amountText(item) }) : amountText(item);
    segments.push({ part: 'floor', kind: 'exercise', id: item.id, name, how: item.perSide ? t('{amount} për çdo anë', { amount }) : amount, seconds: secondsFor({ ...item, sets: 1, rest: 0 }) });
    segments.push({ part: 'floor', kind: 'rest', name: t('Pushim'), how: t('Merr frymë dhe përgatitu.'), seconds: item.rest });
  }
  return segments.slice(0, -1);
}

/** Long stretches that fill about this many seconds. */
export const stretchSegments = (seconds: number): Segment[] =>
  Array.from({ length: Math.max(1, Math.round(seconds / STRETCH_SECONDS)) }, (_, i) => ({ part: 'coolDown', kind: 'stretch', seconds: STRETCH_SECONDS, ...stretches[i % stretches.length] }));

export const beatsToSeconds = (beats: number, speed: number) => (beats * 60) / speed;

/** The whole class, one segment after another. */
export function timeline(lesson: AerobicsClass): Segment[] {
  const { parts, speed, floor, combinations } = lesson;
  const segments: Segment[] = [];
  const step = (part: keyof Parts, id: StepId, beats: number, bpm: number, extra?: Partial<Segment>) =>
    segments.push({ part, kind: 'step', id, name: steps[id].name, how: steps[id].how, seconds: beatsToSeconds(beats, bpm), speed: bpm, ...extra });

  // Warm-up: the low steps of the class, smaller and slower, then a few short stretches.
  const LONG = 4 * STEP_BEATS;
  const slower = Math.min(WARM_UP_SPEED, speed);
  const known: StepId[] = ['march', ...combinations.flat().filter((id) => id in lowSteps && id !== 'march')];
  let left = parts.warmUp * 60;
  const short = parts.warmUp >= 3 ? shortStretches : [];
  left -= short.length * SHORT_STRETCH_SECONDS;
  for (let i = 0; left >= beatsToSeconds(LONG, slower) / 2; i++) {
    step('warmUp', known[i % known.length], LONG, slower);
    left -= beatsToSeconds(LONG, slower);
  }
  for (const stretch of short) segments.push({ part: 'warmUp', kind: 'stretch', seconds: SHORT_STRETCH_SECONDS, ...stretch });

  // Aerobics: each step alone, then the combination again and again.
  const share = (parts.aerobics * 60) / combinations.length;
  combinations.forEach((combination, number) => {
    let time = share;
    combination.forEach((id, at) => { step('aerobics', id, LONG, speed, { combination: { number, at, joined: false }, note: t('Mësoje hapin veç, pastaj i bashkojmë.') }); time -= beatsToSeconds(LONG, speed); });
    for (; time >= beatsToSeconds(LONG, speed) / 2; time -= beatsToSeconds(LONG, speed)) {
      combination.forEach((id, at) => step('aerobics', id, STEP_BEATS, speed, { combination: { number, at, joined: true }, note: t('Tani i gjithë kombinimi, 8 rrahje për çdo hap.') }));
    }
  });

  // The pulse comes down before anyone lies on the floor. The long stretches come at the very end.
  const slowMarches = Math.max(1, Math.round((parts.coolDown * 60) / 3 / beatsToSeconds(LONG, SLOW_SPEED)));
  for (let i = 0; i < slowMarches; i++) step('coolDown', 'march', LONG, SLOW_SPEED);

  segments.push(...floorSegments(floor));

  // Time that no floor exercise could fill goes to the stretches.
  const onFloor = segments.reduce((sum, s) => sum + (s.part === 'floor' ? s.seconds : 0), 0);
  const stretching = (parts.coolDown + parts.floor) * 60 - onFloor - slowMarches * beatsToSeconds(LONG, SLOW_SPEED);
  segments.push(...stretchSegments(stretching));
  return segments;
}

/** Minutes of movement a week that the classes and the walking day give. */
export function weeklyMinutes({ parts, minutes }: AerobicsClass, days: DaysPerWeek): number {
  return classDays(days) * (parts.warmUp + parts.aerobics) + (days - classDays(days)) * minutes;
}

/** What to do on days without a class. */
export function walkingAdvice(lesson: AerobicsClass, days: DaysPerWeek): string {
  const done = weeklyMinutes(lesson, days);
  const goal = cardio.goal;
  if (done >= goal) return t('Me {done} minuta lëvizje në javë e ke arritur synimin prej {goal}.', { done, goal });
  return `${t('Programi të jep rreth {done} minuta lëvizje në javë. Shto edhe {more} minuta ecje në ditët e lira, pak nga pak, deri në {goal} minuta.', { done, goal, more: goal - done })} ${walkingPace()}`;
}

