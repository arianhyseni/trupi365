import type { Minutes } from '../account/options';
import { MIN_EXERCISES, equals, setsByLevel, slotChoices, type ProgramExerciseId, type Slot } from '../data/fitnessProgram';
import {
  FIRST_ROUNDS, LONG_STRENGTH, MOST_ROUNDS, ROUND_REST, functionalNames, functionalParts, notBig, roundSlots, seniorCore, shortRoundSlots, strengthSlots,
} from '../data/functionalProgram';
import { CHANGE_WEEKS } from '../data/aerobicsProgram';
import { SPREAD, mayJump } from './aerobics';
import { coolDownFor } from './guide';
import { earned, secondsFor, stageOf, suits, tooEasy, withDose, type ProgramItem, type Stage } from './program';
import { blockOf, type Training } from './progress';

type Member = Parameters<typeof mayJump>[0];
type Health = NonNullable<Parameters<typeof stageOf>[1]>;

export interface FunctionalWorkout {
  name: string;
  warmUp: number;
  coolDown: number;
  /** The whole workout in minutes. */
  minutes: number;
  /** Big exercises with full rest, before the rounds. Empty in short workouts. */
  strength: ProgramItem[];
  /** One round. `sets` is how many times it is done. */
  round: ProgramItem[];
  /** Minutes for as many good rounds as possible, instead of a fixed number. */
  timed: number | null;
}

export type FunctionalProgram =
  | { status: 'ready'; stage: Stage; workouts: FunctionalWorkout[]; /** The same week with jumps. Null when the member should not jump. */ jumps: FunctionalWorkout[] | null }
  | { status: 'doctor' | 'pregnancy' | 'pain' };

/** Three workouts at most. The fourth training day is for walking. */
export const functionalDays = (days: number) => Math.min(days, 3);

/** A round may take this many seconds longer than its part. */
const SLACK = 60;
/** Fewer lines rather than only one round. */
const FEWEST_LINES = 4;

export function buildFunctionalProgram(profile: Member, health: Health | null, training: Training): FunctionalProgram {
  if (health?.pregnancy) return { status: 'pregnancy' };
  if (health?.needs_doctor && !health.doctor_agreed) return { status: 'doctor' };
  const stage = stageOf(profile, health, training);
  const workouts = weekFor(stage, false);
  if (workouts.some(({ round }) => round.length < MIN_EXERCISES)) return { status: 'pain' };
  return { status: 'ready', stage, workouts, jumps: mayJump(profile, stage) && !health?.recent_birth ? weekFor(stage, true) : null };
}

function weekFor(stage: Stage, jumps: boolean): FunctionalWorkout[] {
  let left = stage.member_number * SPREAD;
  const digit = (choices: number) => { const n = left % choices; left = Math.floor(left / choices); return n; };
  const { warmUp, strength: strengthMinutes, circuit, ...parts } = functionalParts[stage.minutes as Minutes];
  const coolDown = coolDownFor(parts.coolDown, stage.senior);
  const count = functionalDays(stage.days_per_week);
  const inRound: Stage = { ...stage, round: true };
  const less = stage.easierWeek || stage.tired ? 1 : 0;

  const strengths = Array.from({ length: count }, (_, day) => strengthFor(strengthSlots[day], strengthMinutes * 60, stage, digit));
  // Where each member starts in every line. The days of a week take different exercises from there.
  const starts = new Map(roundSlots.map((slot) => [slot, digit(12)]));
  // Heavy sets of five need another weight than a round, so these exercises stay apart for the whole week.
  const heavy = stage.goal === 'strength' && stage.level !== 'beginner';

  return strengths.map((strength, day) => {
    const taken = (heavy ? strengths.flat() : strength).map((item) => item.id);
    const lines = stage.minutes === 10 ? shortRoundSlots[day] : roundSlots;
    const { items, rounds } = roundFor(lines, day, circuit * 60);
    // Once a week, on its last workout, and only for advanced members who may work hard.
    const timed = stage.level === 'advanced' && !stage.careful && !less && day === count - 1 ? circuit : null;
    const seconds = timed ? timed * 60 : roundsSeconds(items, rounds);
    return {
      name: functionalNames[day], warmUp, coolDown, strength, timed,
      round: items.map((item) => ({ ...item, sets: rounds })),
      minutes: Math.round(warmUp + coolDown + (seconds + strength.reduce((sum, item) => sum + secondsFor(item), 0)) / 60),
    };

    function roundFor(slots: Slot[], day: number, available: number) {
      const choicesOf = (slot: Slot) => {
        const all = slotChoices[slot].filter((id) => suits(id, inRound) && !(slot === 'roundPush' && tooEasy(id, inRound)));
        if (stage.senior && slot === 'roundCore' && all.includes(seniorCore)) return [seniorCore];
        const free = all.filter((id) => !taken.includes(id));
        return free.length ? free : all;
      };
      const dose = (id: ProgramExerciseId, slot: Slot) => withDose({ id, slot }, 1, inRound);
      const items: ProgramItem[] = [];
      // When sore areas leave a short round with too little, the other lines fill it up.
      for (const slot of new Set([...slots, ...roundSlots])) {
        if (!slots.includes(slot) && items.length >= MIN_EXERCISES) break;
        const choices = choicesOf(slot);
        const jump = !jumps ? undefined : slot === 'roundSquat' ? 'boxJump' : slot === 'roundMove' ? 'burpee' : undefined;
        // Walking and core exercises also change every eight weeks, as in Fitnes.
        const block = slot === 'roundMove' || slot === 'roundCore' ? blockOf(stage.week) : 0;
        const id = jump && suits(jump, inRound) ? jump : choices[(starts.get(slot)! + day + block) % (choices.length || 1)];
        if (!id) continue;
        const harder = earned({ id, slot }, inRound, (other) => !taken.includes(other) && !items.some((item) => item.id === other));
        items.push(dose(harder, slot));
      }

      const fits = (rounds: number) => roundsSeconds(items, rounds) <= available + SLACK;
      // Shorter exercises first, then fewer lines, so there is time for two rounds.
      for (let i = items.length - 1; i >= 0 && !fits(FIRST_ROUNDS); i--) {
        const { slot } = items[i];
        items[i] = [items[i], ...choicesOf(slot).map((id) => dose(id, slot))].reduce((best, item) => (secondsFor(item) < secondsFor(best) ? item : best));
      }
      const fewest = stage.minutes === 10 ? MIN_EXERCISES : FEWEST_LINES;
      const all = [...items];
      for (const slot of ['roundMove', 'roundCore', 'roundHinge']) {
        const at = items.findIndex((item) => item.slot === slot);
        if (!fits(FIRST_ROUNDS) && at >= 0 && items.length > fewest) items.splice(at, 1);
      }
      if (!fits(FIRST_ROUNDS)) return { items: all, rounds: 1 };

      // Beginners start with two rounds and get another one every two weeks, as long as it fits.
      const most = stage.level === 'beginner' ? FIRST_ROUNDS + Math.floor((stage.week - 1) / CHANGE_WEEKS) : MOST_ROUNDS;
      let rounds = FIRST_ROUNDS;
      while (rounds < Math.min(most, MOST_ROUNDS) && fits(rounds + 1)) rounds++;
      return { items, rounds: Math.max(1, rounds - less) };
    }
  });

  function strengthFor(slots: Slot[], available: number, stage: Stage, digit: (choices: number) => number): ProgramItem[] {
    if (!available) return [];
    const items: ProgramItem[] = [];
    for (const slot of slots.slice(0, available > LONG_STRENGTH * 60 ? 2 : 1)) {
      const free = (id: ProgramExerciseId) => !items.some((item) => item.id === id);
      const first = slotChoices[slot].find((id) => suits(id, stage) && free(id));
      if (!first) continue;
      const choices = [first, ...(equals[first] ?? []).filter((id) => suits(id, stage) && free(id) && !notBig.includes(id) && !tooEasy(id, stage))];
      items.push(withDose({ id: earned({ id: choices[digit(choices.length)], slot }, stage, free), slot }, 1, stage));
    }
    // Sets take turns between the exercises until the time is used.
    const { most } = setsByLevel[stage.level];
    for (let more = true; more;) {
      more = false;
      for (const item of items) {
        const total = items.reduce((sum, i) => sum + secondsFor(i), 0);
        if (item.sets >= most || total + secondsFor({ ...item, sets: 1 }) > available) continue;
        item.sets++;
        more = true;
      }
    }
    return items.map((item) => ({ ...item, sets: Math.max(1, item.sets - less) }));
  }
}

/** Seconds for all rounds, with the longer rest between them and none after the last exercise. */
function roundsSeconds(items: ProgramItem[], rounds: number): number {
  if (!items.length) return 0;
  const { rest } = items[0];
  return rounds * items.reduce((sum, item) => sum + secondsFor({ ...item, sets: 1 }), 0) + (rounds - 1) * (roundRest(items) - rest) - rest;
}

/** The rest after the last exercise of a round. */
export const roundRest = (items: Pick<ProgramItem, 'rest'>[]) => Math.max(ROUND_REST, items[0].rest);
