import type { Profile, SavedHealth } from '../account/options';
import { bodyAreas } from '../data/bodyAreas';
import { programExercises, type Load, type ProgramExercise, type ProgramExerciseId } from '../data/fitnessProgram';
import { cardioMinutes, isCardio, ownExtra, powerDose, type OwnExtra } from '../data/ownExtras';
import { library, type LibraryExercise } from '../data/library';
import { programLogging } from '../data/logging';
import { memberExercise, memberExercises, memberLoad } from '../data/memberExercises';
import type { Muscle } from '../data/muscles';
import { isExtra, isTravel, nameToSave, workoutName } from '../data/plans';
import { readyExtra, readyMinutes } from '../data/readyWorkouts';
import { t } from '../i18n';
import { amountText, doseOf, hasEquipment, isSafe, needsMet, secondsFor, stageOf, withDose, type ProgramItem, type Stage } from './program';
import type { Training } from './progress';
import { percentIn, planWeekOf, repsIn, setsIn, type OwnPlan, type PlanWeek } from './ownPlan';
import { adviceFor, adviceForReps, amountFor, type Advice, type Rule } from './ownRules';
import { mayUseReady, readyDose, setsFor } from './readyWorkout';
import { weekStart } from './streak';
import { withoutLonely } from './superset';
import type { ExercisePlan } from './training';
import { weightText } from './units';
import { mayTrain, plannedDays, type WeekExercise, type WeekWorkout } from './week';

/** One exercise as the member planned it. */
export interface OwnExercise {
  id: string;
  /** Always 1 for cardio, which has only minutes. */
  sets: number;
  /** One number for seconds, two for a range of repetitions. */
  amount: readonly [number] | readonly [number, number];
  rest: number;
  /** Done in turns with the exercises of the same day that have the same number. */
  superset?: number;
  /** How it gets harder. Without one, the site suggests a weight. */
  rule?: Rule;
}

export interface OwnDay {
  /** 0 is Monday. */
  day: number;
  /** Empty until the member gives it one. Then it is named after what it trains. */
  name: string;
  exercises: OwnExercise[];
}

export interface OwnProgram {
  id: string;
  /** Empty until the member gives it one. */
  name: string;
  /** Empty for the ones without a folder. */
  folder: string;
  days: OwnDay[];
  /** Null repeats the same week. */
  plan: OwnPlan | null;
  /** The day the plan began, yyyy-mm-dd. Null for a program that was never used. */
  started_on: string | null;
  /** Otherwise the member follows the program of the site. */
  in_use: boolean;
  /** The heaviest weight for one repetition by exercise, as the member typed it. The same for all their programs. */
  maxes: Record<string, number>;
}

export const programName = ({ name }: Pick<OwnProgram, 'name'>) => name || t('Programi im');

export const MOST_OWN_EXERCISES = 10;
export const LONGEST_NAME = 40;
export const LONGEST_FOLDER = 30;
export const ownLimits = { sets: [1, 10, 1], reps: [1, 50, 1], seconds: [5, 300, 5], rest: [0, 300, 15], minutes: [cardioMinutes.least, cardioMinutes.most, 1] } as const;

/** The page with the exercises that the member added. */
export const MY_EXERCISES = '/programi-im/ushtrimet';

const byId = new Map(library.map((e) => [e.id, e]));
const inProgram = (id: string): id is ProgramExerciseId => id in programExercises;

/** Exercises with an approved dose. Only these can be in an own program. */
export const ownLibrary: LibraryExercise[] = library.filter((e) => inProgram(e.id) || readyExtra(e.id) || ownExtra(e.id));
/** The exercises that the member added, in the shape of the library, so they are found by name and by part of the body too. */
export const memberLibrary = (): LibraryExercise[] => memberExercises().map(({ id, name, main, helping }) => ({
  id, name, main, helping, slug: '', otherSlug: '', albanian: name, original: name, english: '', equipment: '', group: 'core',
}));
const known = new Set(ownLibrary.map((e) => e.id));

/** The name and the muscles of an exercise from the library, or of one that the member added. */
export function infoOf(id: string): { name: string; english: string; main: Muscle[]; helping: Muscle[]; slug?: string } {
  const own = memberExercise(id);
  return own ? { name: own.name, english: own.name, main: own.main, helping: own.helping } : byId.get(id)!;
}

/** The same rules for pain, age and the weeks after a birth as in the program of the site. The level is the member's own choice. */
export function mayAdd(id: string, stage: Stage, health: SavedHealth | null): boolean {
  if (inProgram(id)) return isSafe(id, stage);
  // Their own exercises are their own judgement, but not without the doctor's yes.
  if (memberExercise(id)) return mayTrain(health);
  const extra = ownExtra(id);
  if (extra) return suitsHealth(extra, stage);
  // For these, it is not written down which painful areas they load.
  return known.has(id) && mayUseReady(health);
}

const suitsHealth = ({ avoid, notAfterBirth, notForSeniors }: OwnExtra, { sore, afterBirth, senior }: Stage) =>
  !(afterBirth && notAfterBirth) && !(senior && notForSeniors) && !avoid.some((area) => sore.includes(area));

const hasAllFor = (id: string, stage: Stage): boolean => {
  if (memberExercise(id)) return true;
  if (inProgram(id)) return needsMet(id, stage);
  const extra = ownExtra(id);
  return extra ? hasEquipment(extra, stage) : stage.place !== 'home' || readyExtra(id)?.kind === 'reps' || readyExtra(id)?.load === 'hold';
};

/** What the member does not have at home, or null. */
export const missingEquipment = (id: string, stage: Stage): string | null => (hasAllFor(id, stage) ? null : byId.get(id)!.equipment);

/** The level an exercise is meant for, when it is above the member's own. */
export function meantFor(id: string, { level }: Stage) {
  const from = inProgram(id) ? (programExercises[id] as ProgramExercise).from : ownExtra(id)?.from;
  return from && level !== 'advanced' && from !== level ? from : null;
}

function kindOf(id: string): Pick<ProgramExercise, 'load' | 'perSide'> {
  const own = memberExercise(id);
  return own ? memberLoad(own) : inProgram(id) ? programExercises[id] : ownExtra(id) ?? readyExtra(id)!;
}
export const loadOf = (id: string): Load => kindOf(id).load;
/** Jumps and Olympic lifts, which need fresh muscles. */
export const isFast = (id: string) => id === 'boxJump' || ownExtra(id)?.power === true;

const traitsOf = (id: string) => {
  const { load, perSide = false } = kindOf(id);
  return { perSide, loaded: load === 'weight', unit: load === 'hold' ? 'seconds' as const : 'reps' as const };
};

/** The approved sets, repetitions and rest for this member. They can change them. */
export function suggestedDose(id: string, stage: Stage): OwnExercise {
  if (isCardio(id)) return { id, sets: 1, amount: [cardioMinutes.suggested * 60], rest: 0 };
  const sets = setsFor(stage);
  // With this many minutes there are no circuits, which have a shorter rest.
  const unhurried = { ...stage, minutes: 45 } as const;
  const own = memberExercise(id);
  if (own) {
    const { amount, rest } = doseOf(memberLoad(own), sets, unhurried);
    return { id, sets, amount, rest };
  }
  const extra = ownExtra(id);
  if (extra?.power) return { id, sets, amount: powerDose.reps, rest: powerDose.rest };
  if (extra) {
    const { amount, rest } = doseOf(extra, sets, unhurried);
    // A heavy set of a few repetitions needs the longest rest, whatever the goal.
    const heavy = extra.load === 'weight' && extra.reps !== undefined && extra.reps[1] <= powerDose.reps[1];
    return { id, sets, amount, rest: heavy ? powerDose.rest : rest };
  }
  const { amount, rest } = inProgram(id) ? withDose({ id, slot: 'hold' }, sets, unhurried) : readyDose(id as 'pecDeck', stage);
  return { id, sets, amount, rest };
}

const asItem = (exercise: OwnExercise): ProgramItem => ({ slot: 'hold', ...exercise, id: exercise.id as ProgramExerciseId, ...traitsOf(exercise.id) });
export const isPerSide = (id: string) => traitsOf(id).perSide;
export const isHeld = (id: string) => traitsOf(id).unit === 'seconds';

export const minutesOf = ({ amount }: OwnExercise) => Math.round(amount[0] / 60);
export const withMinutes = (exercise: OwnExercise, minutes: number): OwnExercise => ({ ...exercise, amount: [minutes * 60] });

/** For the sets per muscle. The minutes of cardio are not sets, they only color the body. */
export const muscleWork = ({ id, sets }: OwnExercise) => {
  const { main, helping } = infoOf(id);
  return { sets: isCardio(id) ? 0 : sets, main, helping };
};

/** "8–10", "10", "30 s" or "10 min". */
export function ownAmount(exercise: OwnExercise): string {
  if (isCardio(exercise.id)) return `${minutesOf(exercise)}\u00a0min`;
  const [low, high] = exercise.amount;
  return amountText({ ...asItem(exercise), amount: low === high ? [low] : exercise.amount });
}

/** "3 × 8–10". Cardio has only its minutes. */
export const ownDose = (exercise: OwnExercise) => (isCardio(exercise.id) ? ownAmount(exercise) : `${exercise.sets} × ${ownAmount(exercise)}`);

/** The whole workout in minutes, with warm-up and cool-down. */
export const ownMinutes = (exercises: OwnExercise[]) =>
  Math.round(readyMinutes.warmUp + readyMinutes.coolDown + exercises.reduce((sum, e) => sum + secondsFor(asItem(e)), 0) / 60);

/** From this many parts of the body, a workout is for all of it. */
const FULL_BODY = 5;

export function ownName({ name, exercises }: Pick<OwnDay, 'name' | 'exercises'>): string {
  if (name) return workoutName(name);
  const setsOf = (muscles: string[]) => exercises.filter((e) => !isCardio(e.id)).reduce((sum, e) => sum + (infoOf(e.id).main.some((m) => muscles.includes(m)) ? e.sets : 0), 0);
  const areas = bodyAreas.map((area) => ({ name: area.name, sets: setsOf(area.muscles) })).filter((a) => a.sets > 0).sort((a, b) => b.sets - a.sets);
  if (exercises.length && exercises.every((e) => isCardio(e.id))) return t('Kardio');
  if (!areas.length) return t('Stërvitja ime');
  if (areas.length >= FULL_BODY) return t('Trup i plotë');
  return areas.length === 1 ? areas[0].name : t('{first} dhe {second}', { first: areas[0].name, second: areas[1].name.toLowerCase() });
}

/** Some names tell the calendar and the weights that a workout is something else, so they stay taken. */
export const isTakenName = (name: string) => isExtra(name) || isTravel(name);

/** What is written down for a set of this exercise. */
export function loggingOf(id: string): Pick<ExercisePlan, 'kind' | 'optionalWeight'> {
  if (inProgram(id)) return programLogging(id);
  return { kind: (memberExercise(id) ?? ownExtra(id) ?? readyExtra(id)!).kind, optionalWeight: false };
}

function planOf(exercise: OwnExercise, advice?: Advice): ExercisePlan {
  const { id, sets, amount, rest, superset } = exercise;
  return {
    id, sets, rest, name: infoOf(id).name, own: true, perSide: isPerSide(id),
    ...loggingOf(id),
    target: ownAmount(exercise),
    range: amount.length === 2 ? amount : undefined,
    preset: amount.length === 1 ? { seconds: amount[0] } : amount[0] === amount[1] ? { reps: amount[0] } : {},
    ...(superset !== undefined && { superset }),
    ...(advice && { advice }),
  };
}

/** An exercise that the member planned or added, ready to show. */
export function ownExercise(e: OwnExercise, advice?: Advice): WeekExercise {
  const { name, slug, main, helping } = infoOf(e.id);
  return {
    name, main, helping, link: slug ? `/ushtrimet/${slug}` : MY_EXERCISES, sets: isCardio(e.id) ? 0 : e.sets, plan: planOf(e, advice),
    dose: ownDose(e),
    detail: [advice?.kg && weightText(advice.kg), isPerSide(e.id) && t('Për çdo anë'), !isCardio(e.id) && t('Pushim {rest} s', { rest: e.rest })].filter(Boolean).join('. '),
  };
}

/** Heavy sets need a longer rest than the program may have. */
const restFor = ([, most]: readonly [number, number], rest: number) => Math.max(rest, most <= 3 ? 180 : most <= 6 ? 120 : 0);

/** The exercises whose repetitions follow the phase: those with a percentage, or all heavy ones in a program without any. */
function followsPhase(days: OwnDay[]): (exercise: OwnExercise) => boolean {
  const withPercent = days.some((d) => d.exercises.some((e) => e.rule?.kind === 'percent'));
  // A fixed increase only works with the same repetitions every time.
  return withPercent ? (e) => e.rule?.kind === 'percent' : (e) => loadOf(e.id) === 'weight' && !isFast(e.id) && e.rule?.kind !== 'linear';
}

function inPhase(days: OwnDay[], { phase, inPhase: week }: PlanWeek, careful: boolean): OwnDay[] {
  const follows = followsPhase(days);
  const reps = repsIn(phase, careful);
  const [least, most] = ownLimits.sets;
  return days.map((d) => ({
    ...d, exercises: d.exercises.map((e) => {
      if (isCardio(e.id)) return e;
      const sets = Math.min(most, Math.max(least, e.sets + setsIn(phase, careful)));
      const rule: Rule | undefined = e.rule?.kind === 'percent' ? { ...e.rule, percent: Math.max(30, Math.min(100, e.rule.percent + percentIn(phase, week))) } : e.rule;
      return { ...e, sets, ...(rule && { rule }), ...(reps && follows(e) && { amount: reps, rest: restFor(reps, e.rest) }) };
    }),
  }));
}

/** The workouts take turns: this week begins with the one after the last one done before it. */
function inTurns(days: OwnDay[], { today, workouts }: Training): OwnDay[] {
  const sorted = [...days].sort((a, b) => a.day - b.day);
  const different = sorted.filter((d, i) => sorted.findIndex((o) => ownName(o) === ownName(d)) === i);
  if (different.length === sorted.length) return sorted;
  const monday = weekStart(today);
  const last = workouts.filter((w) => w.performed_on < monday).map((w) => different.findIndex((d) => nameToSave(ownName(d)) === nameToSave(w.name))).find((at) => at >= 0);
  const first = last === undefined ? 0 : last + 1;
  return sorted.map((d, i) => ({ ...different[(first + i) % different.length], day: d.day }));
}

type Planned = Pick<OwnProgram, 'days'> & Partial<Pick<OwnProgram, 'plan' | 'started_on' | 'maxes'>>;

/** The sets and repetitions of this week, after the plan and the turns. */
export function daysNow({ days, plan, started_on }: Planned, { training, careful }: Stage): OwnDay[] {
  const now = planWeekOf(plan, started_on, training.today);
  const turned = plan?.turns ? inTurns(days, training) : days;
  return now && now !== 'over' ? inPhase(turned, now, careful) : turned;
}

/** An exercise as it is done today, with the weight or the repetitions that its rule asks for. */
function advised(e: OwnExercise, workout: string, own: Planned, { training, careful }: Stage, newReps: boolean): WeekExercise {
  const member = { training, careful, maxes: own.maxes ?? {} };
  const { rule } = e;
  const weight = loggingOf(e.id).kind === 'weight';
  if (rule?.kind === 'more' && !isCardio(e.id)) {
    const [start] = e.amount;
    const amount = amountFor(rule, { id: e.id, sets: e.sets, start }, workout, isHeld(e.id) ? 'seconds' : 'reps', member);
    return ownExercise({ ...e, amount: isHeld(e.id) ? [amount] : [amount, amount] });
  }
  if (!weight || e.amount.length !== 2) return ownExercise(e);
  const range = e.amount;
  const advice = rule ? adviceFor(rule, { id: e.id, sets: e.sets, range }, workout, member) : newReps ? adviceForReps(e.id, range, workout, member) : null;
  return ownExercise(e, advice ?? undefined);
}

/** The week of an own program. Exercises that no longer suit new health answers are left out and counted. */
export function ownWeek(own: Planned, stage: Stage, health: SavedHealth | null): { days: number[]; workouts: WeekWorkout[]; leftOut: number } {
  const days = daysNow(own, stage);
  const now = planWeekOf(own.plan, own.started_on, stage.training.today);
  const newReps = now !== null && now !== 'over' && repsIn(now.phase, stage.careful) !== undefined;
  const follows = followsPhase(days);
  const all = days.flatMap((d) => d.exercises);
  const fit = days
    .map((d) => ({ day: d.day, name: ownName(d), exercises: withoutLonely(d.exercises.filter((e) => mayAdd(e.id, stage, health))) }))
    .filter((d) => d.exercises.length)
    .sort((a, b) => a.day - b.day);
  return {
    days: fit.map((d) => d.day),
    leftOut: all.length - fit.flatMap((d) => d.exercises).length,
    workouts: fit.map((d) => ({
      name: d.name,
      circuit: false,
      intro: [t('Rreth {workout} minuta, bashkë me {extra}. Ngrohu me lëvizje të lehta dhe një seri të lehtë.', {
        workout: ownMinutes(d.exercises), extra: t('ngrohjen ({warmUp}\u00a0min) dhe zgjatjen në fund ({coolDown}\u00a0min)', readyMinutes),
      })],
      exercises: d.exercises.map((e) => advised(e, d.name, own, stage, newReps && follows(e))),
    })),
  };
}

/** The member's own week when they train with it, or null when they follow the program of the site. */
export function ownWeekInUse(own: OwnProgram | null, profile: Profile, health: SavedHealth | null, training: Training) {
  if (!own?.in_use || !mayTrain(health)) return null;
  return ownWeek(own, stageOf(profile, health, training), health);
}

/** Training days a week in the program the member follows now. */
export const daysToTrain = (own: OwnProgram | null, profile: Profile, health: SavedHealth | null, training: Training): number =>
  ownWeekInUse(own, profile, health, training)?.days.length || plannedDays(profile, health, training.workouts);

/** Reads a saved program. Exercises that the site no longer has are dropped. */
export function readOwnDays(value: unknown): OwnDay[] {
  if (!Array.isArray(value)) return [];
  return (value as OwnDay[]).map((d) => ({ ...d, exercises: withoutLonely(d.exercises.filter((e) => known.has(e.id) || memberExercise(e.id))) })).filter((d) => d.exercises.length);
}

/** Moves a workout to another weekday. When that day has one too, they change places. */
export const moveDay = (days: OwnDay[], from: number, to: number): OwnDay[] =>
  days.map((d) => (d.day === from ? { ...d, day: to } : d.day === to ? { ...d, day: from } : d));

/** With turns, workouts of the same name stay the same: what changed on one day changes on the others too. */
export function withSameNames(days: OwnDay[], before: OwnDay[]): OwnDay[] {
  const changed = days.filter((d) => d.name && !before.some((b) => b.exercises === d.exercises));
  return days.map((d) => ({ ...d, exercises: changed.find((c) => c.name === d.name)?.exercises ?? d.exercises }));
}
/** Two or more days have a workout with the same name. */
export const hasRepeats = (days: OwnDay[]) => days.some((d, i) => d.name !== '' && days.findIndex((o) => o.name === d.name) !== i);
