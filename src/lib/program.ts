import type { Level, Profile, SavedHealth } from '../account/options';
import {
  CIRCUIT_MINUTES, CIRCUIT_REST, FEWEST_SETS, MAX_EXERCISES, MIN_EXERCISES, SHORT_REST,
  bodyReps, circuitStrengthReps, coolDownMinutes, holdSeconds, lightReps, perSideReps, programExercises, setsByLevel, slotChoices,
  warmUpMinutes, weightDoses, workoutPlans,
  type ProgramExercise, type ProgramExerciseId, type Range, type Slot,
} from '../data/fitnessProgram';

/** Loaded repetitions are slower. */
const SECONDS_PER_LOADED_REP = 4;
const SECONDS_PER_REP = 3;
const levelOrder: Level[] = ['beginner', 'middle', 'advanced'];

export interface ProgramItem {
  id: ProgramExerciseId;
  /** What the exercise is there for. It can be swapped for another one with the same slot. */
  slot: Slot;
  sets: number;
  /** One number for seconds, two for a range of repetitions. */
  amount: readonly [number] | readonly [number, number];
  unit: 'reps' | 'seconds';
  perSide: boolean;
  loaded: boolean;
  rest: number;
}

export interface ProgramWorkout {
  name: string;
  circuit: boolean;
  warmUp: number;
  coolDown: number;
  items: ProgramItem[];
}

export type Program =
  | { status: 'ready'; workouts: ProgramWorkout[] }
  /** A doctor has to agree first. */
  | { status: 'doctor' }
  /** Needs a specialist, so there is no program even after a doctor agrees. */
  | { status: 'pregnancy' }
  /** The painful areas rule out too many exercises. */
  | { status: 'pain' };

type Picked = Pick<ProgramItem, 'id' | 'slot'>;
type Answers = Pick<Profile, 'goal' | 'level' | 'place' | 'equipment' | 'days_per_week' | 'minutes'>;
type Health = Pick<SavedHealth, 'needs_doctor' | 'doctor_agreed' | 'pregnancy' | 'sore_areas'>;

export function buildFitnessProgram(profile: Answers, health: Health | null): Program {
  if (health?.pregnancy) return { status: 'pregnancy' };
  if (health?.needs_doctor && !health.doctor_agreed) return { status: 'doctor' };

  const answers = answersFor(profile, health);
  const sore = health?.sore_areas ?? [];

  const week = workoutPlans[profile.days_per_week]
    .map((plan) => plan.map(({ name, slots }) => ({ name, picks: pickExercises(slots, answers, sore) })))
    .find((plan) => plan.every(({ picks }) => picks.length >= MIN_EXERCISES));
  if (!week) return { status: 'pain' };

  const workouts = week.map(({ name, picks }) => ({
    name,
    circuit: isCircuit(answers),
    warmUp: warmUpMinutes[profile.minutes],
    coolDown: coolDownMinutes[profile.minutes],
    items: fitToTime(picks, answers),
  }));
  return { status: 'ready', workouts };
}

/** Other exercises that fit the same slot and this member, with the same number of sets. `used` is what the workout already has. */
export function swapChoices({ id, slot, sets }: Pick<ProgramItem, 'id' | 'slot' | 'sets'>, used: string[], profile: Answers, health: Health | null): ProgramItem[] {
  const answers = answersFor(profile, health);
  return slotChoices[slot]
    .filter((choice) => choice !== id && !used.includes(choice) && suits(programExercises[choice], answers, health?.sore_areas ?? []))
    .map((choice) => withDose({ id: choice, slot }, sets, answers));
}

/** Members who needed a doctor's yes start as beginners, whatever level they chose. */
const answersFor = (profile: Answers, health: Health | null): Answers => ({ ...profile, level: health?.needs_doctor ? 'beginner' : profile.level });

const isCircuit = ({ minutes }: Pick<Answers, 'minutes'>) => minutes <= CIRCUIT_MINUTES;

function pickExercises(slots: Slot[], answers: Answers, sore: SavedHealth['sore_areas']): Picked[] {
  const picked: Picked[] = [];
  for (const slot of slots) {
    const id = slotChoices[slot].find((choice) => !picked.some((p) => p.id === choice) && suits(programExercises[choice], answers, sore));
    if (id) picked.push({ id, slot });
  }
  return picked.length > MAX_EXERCISES ? picked.filter((p) => p.slot !== 'balance') : picked;
}

function suits(exercise: ProgramExercise, answers: Answers, sore: SavedHealth['sore_areas']): boolean {
  const { level, place, equipment } = answers;
  if (exercise.barbell && isCircuit(answers)) return false;
  if (exercise.from && levelOrder.indexOf(level) < levelOrder.indexOf(exercise.from)) return false;
  if (exercise.avoid.some((area) => sore.includes(area))) return false;
  // Members who swim also train in a gym.
  const has = place === 'home' ? equipment : ['gym'];
  return !exercise.needs || exercise.needs.some((need) => has.includes(need));
}

/** Takes exercises in order until the minutes are used, then spends what is left on more sets. */
function fitToTime(picks: Picked[], answers: Answers): ProgramItem[] {
  const { minutes, level } = answers;
  const available = (minutes - warmUpMinutes[minutes] - coolDownMinutes[minutes]) * 60;
  const { usual, most } = setsByLevel[level];
  const total = (items: ProgramItem[]) => items.reduce((sum, item) => sum + secondsFor(item), 0);

  const take = (sets: number) => {
    const items: ProgramItem[] = [];
    for (const pick of picks.slice(0, MAX_EXERCISES)) {
      const next = [...items, withDose(pick, sets, answers)];
      if (total(next) > available) break;
      items.push(next[next.length - 1]);
    }
    return items;
  };

  // Fewer sets rather than fewer than three exercises.
  let items = take(usual);
  for (let sets = usual - 1; items.length < MIN_EXERCISES && sets >= FEWEST_SETS; sets--) items = take(sets);

  if (isCircuit(answers)) {
    // Everyone in a circuit does the same number of rounds.
    for (;;) {
      const more = items.map((item) => ({ ...item, sets: item.sets + 1 }));
      if (more[0].sets > most || total(more) > available) return items;
      items = more;
    }
  }
  for (const item of items) {
    while (item.sets < most && total(items) + secondsFor({ ...item, sets: 1 }) <= available) item.sets++;
  }
  return items;
}

function withDose({ id, slot }: Picked, sets: number, answers: Answers): ProgramItem {
  const { goal, level } = answers;
  const exercise: ProgramExercise = programExercises[id];
  const { load } = exercise;
  const weight = weightDoses[level === 'beginner' ? 'beginner' : goal];
  const perSide = exercise.perSide ?? false;
  const rest = isCircuit(answers) ? CIRCUIT_REST : load === 'weight' ? weight.rest : SHORT_REST;
  const base = { id, slot, sets, perSide, rest, loaded: load === 'weight' };
  if (load === 'hold') return { ...base, amount: [holdSeconds[level]], unit: 'seconds' };
  return { ...base, amount: exercise.reps ?? repsFor(), unit: 'reps' };

  function repsFor(): Range {
    if (load === 'light') return lightReps;
    if (load === 'body') return perSide ? perSideReps : bodyReps[level];
    if (goal === 'strength' && level !== 'beginner') return isCircuit(answers) ? circuitStrengthReps : weight.reps;
    return perSide ? perSideReps : weight.reps;
  }
}

/** Work and rest for all sets, counted at the middle of the range. */
export function secondsFor(item: ProgramItem): number {
  const middle = item.amount.reduce((sum, n) => sum + n, 0) / item.amount.length;
  const each = item.unit === 'seconds' ? 1 : item.loaded ? SECONDS_PER_LOADED_REP : SECONDS_PER_REP;
  return item.sets * (middle * each * (item.perSide ? 2 : 1) + item.rest);
}

/** The whole workout in minutes, with warm-up and cool-down. */
export function workoutMinutes({ warmUp, coolDown, items }: ProgramWorkout): number {
  return Math.round(warmUp + coolDown + items.reduce((sum, item) => sum + secondsFor(item), 0) / 60);
}

/** The amount for one set, such as "8–10" or "30 s". */
export function amountText({ amount, unit }: ProgramItem): string {
  return `${amount.join('–')}${unit === 'seconds' ? '\u00a0s' : ''}`;
}
