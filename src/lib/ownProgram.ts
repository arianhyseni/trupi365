import { hasFitnessProgram, type Profile, type SavedHealth } from '../account/options';
import { bodyAreas } from '../data/bodyAreas';
import { programExercises, type Load, type ProgramExercise, type ProgramExerciseId } from '../data/fitnessProgram';
import { cardioMinutes, isCardio, ownExtra, powerDose, type OwnExtra } from '../data/ownExtras';
import { library, type LibraryExercise } from '../data/library';
import { programLogging } from '../data/logging';
import { isExtra, isTravel, nameToSave, workoutName } from '../data/plans';
import { readyExtra, readyMinutes } from '../data/readyWorkouts';
import { t } from '../i18n';
import { amountText, buildFitnessProgram, doseOf, hasEquipment, isSafe, needsMet, secondsFor, stageOf, withDose, type ProgramItem, type Stage } from './program';
import { buildFunctionalProgram } from './functional';
import { buildHiitProgram } from './hiit';
import type { Training } from './progress';
import { mayUseReady, readyDose, setsFor } from './readyWorkout';
import type { ExercisePlan } from './training';
import { trainingDaysOf } from './trainingDays';
import { fitnessWeek, functionalWeek, hiitWeek, isHiit, mayTrain, plannedDays, sampleWeek, type WeekWorkout } from './week';

/** One exercise as the member planned it. */
export interface OwnExercise {
  id: string;
  /** Always 1 for cardio, which has only minutes. */
  sets: number;
  /** One number for seconds, two for a range of repetitions. */
  amount: readonly [number] | readonly [number, number];
  rest: number;
}

export interface OwnDay {
  /** 0 is Monday. */
  day: number;
  /** Empty until the member gives it one. Then it is named after what it trains. */
  name: string;
  exercises: OwnExercise[];
}

export interface OwnProgram {
  days: OwnDay[];
  /** Otherwise the member follows the program of the site. */
  in_use: boolean;
}

export const MOST_OWN_EXERCISES = 10;
export const LONGEST_NAME = 40;
export const ownLimits = { sets: [1, 10, 1], reps: [1, 50, 1], seconds: [5, 300, 5], rest: [0, 300, 15], minutes: [cardioMinutes.least, cardioMinutes.most, 1] } as const;

const byId = new Map(library.map((e) => [e.id, e]));
const inProgram = (id: string): id is ProgramExerciseId => id in programExercises;

/** Exercises with an approved dose. Only these can be in an own program. */
export const ownLibrary: LibraryExercise[] = library.filter((e) => inProgram(e.id) || readyExtra(e.id) || ownExtra(e.id));
const known = new Set(ownLibrary.map((e) => e.id));

/** The same rules for pain, age and the weeks after a birth as in the program of the site. The level is the member's own choice. */
export function mayAdd(id: string, stage: Stage, health: SavedHealth | null): boolean {
  if (inProgram(id)) return isSafe(id, stage);
  const extra = ownExtra(id);
  if (extra) return suitsHealth(extra, stage);
  // For these, it is not written down which painful areas they load.
  return known.has(id) && mayUseReady(health);
}

const suitsHealth = ({ avoid, notAfterBirth, notForSeniors }: OwnExtra, { sore, afterBirth, senior }: Stage) =>
  !(afterBirth && notAfterBirth) && !(senior && notForSeniors) && !avoid.some((area) => sore.includes(area));

const hasAllFor = (id: string, stage: Stage): boolean => {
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

const kindOf = (id: string): Pick<ProgramExercise, 'load' | 'perSide'> => (inProgram(id) ? programExercises[id] : ownExtra(id) ?? readyExtra(id)!);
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
export const muscleWork = ({ id, sets }: OwnExercise) => ({ sets: isCardio(id) ? 0 : sets, main: byId.get(id)!.main, helping: byId.get(id)!.helping });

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
  const setsOf = (muscles: string[]) => exercises.filter((e) => !isCardio(e.id)).reduce((sum, e) => sum + (byId.get(e.id)?.main.some((m) => muscles.includes(m)) ? e.sets : 0), 0);
  const areas = bodyAreas.map((area) => ({ name: area.name, sets: setsOf(area.muscles) })).filter((a) => a.sets > 0).sort((a, b) => b.sets - a.sets);
  if (exercises.length && exercises.every((e) => isCardio(e.id))) return t('Kardio');
  if (!areas.length) return t('Stërvitja ime');
  if (areas.length >= FULL_BODY) return t('Trup i plotë');
  return areas.length === 1 ? areas[0].name : t('{first} dhe {second}', { first: areas[0].name, second: areas[1].name.toLowerCase() });
}

/** Some names tell the calendar and the weights that a workout is something else, so they stay taken. */
export const isTakenName = (name: string) => isExtra(name) || isTravel(name);

function ownPlan(exercise: OwnExercise): ExercisePlan {
  const { id, sets, amount, rest } = exercise;
  const extra = inProgram(id) ? null : ownExtra(id) ?? readyExtra(id)!;
  return {
    id, sets, rest, name: byId.get(id)!.name, own: true, perSide: isPerSide(id),
    ...(extra ? { kind: extra.kind, optionalWeight: false } : programLogging(id as ProgramExerciseId)),
    target: ownAmount(exercise),
    range: amount.length === 2 ? amount : undefined,
    preset: amount.length === 1 ? { seconds: amount[0] } : amount[0] === amount[1] ? { reps: amount[0] } : {},
  };
}

/** The week of an own program. Exercises that no longer suit new health answers are left out and counted. */
export function ownWeek({ days }: Pick<OwnProgram, 'days'>, stage: Stage, health: SavedHealth | null): { days: number[]; workouts: WeekWorkout[]; leftOut: number } {
  const all = days.flatMap((d) => d.exercises);
  const fit = days
    .map((d) => ({ day: d.day, name: ownName(d), exercises: d.exercises.filter((e) => mayAdd(e.id, stage, health)) }))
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
      exercises: d.exercises.map((e) => {
        const { name, slug, main, helping } = byId.get(e.id)!;
        return {
          name, main, helping, link: `/ushtrimet/${slug}`, sets: isCardio(e.id) ? 0 : e.sets, plan: ownPlan(e),
          dose: ownDose(e),
          detail: [isPerSide(e.id) && t('Për çdo anë'), !isCardio(e.id) && t('Pushim {rest} s', { rest: e.rest })].filter(Boolean).join('. '),
        };
      }),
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

/** The strength workouts of the member's current week, to start an own program from. Classes and walks can't be copied. */
export function copyOfWeek(profile: Profile, health: SavedHealth | null, training: Training): OwnDay[] {
  const days = trainingDaysOf(profile);
  const stage = stageOf(profile, health, training);
  let week: WeekWorkout[] = [];
  let approved = true;
  if (hasFitnessProgram(profile.sport)) {
    const program = buildFitnessProgram(profile, health, training);
    if (program.status === 'ready') week = fitnessWeek(program.workouts, profile.days_per_week);
  } else if (profile.sport === 'hiit') {
    const program = buildHiitProgram(profile, health, training);
    if (program.status === 'ready') week = hiitWeek(program.class, program.strength, days);
  } else if (profile.sport === 'crossfit') {
    const program = buildFunctionalProgram(profile, health, training);
    if (program.status === 'ready') week = functionalWeek(program.workouts, profile.days_per_week);
  } else if (profile.sport !== 'aerobics' && mayTrain(health)) {
    week = sampleWeek(profile.place, profile.days_per_week);
    approved = false;
  }
  // An easier week has one set less only for now.
  const less = stage.easierWeek || stage.tired ? 1 : 0;
  return week.flatMap((workout, i): OwnDay[] => {
    if (isHiit(workout)) return [];
    const exercises = workout.exercises.filter((e) => mayAdd(e.plan.id, stage, health)).map(({ plan, sets }): OwnExercise => {
      const suggested = suggestedDose(plan.id, stage);
      if (!approved) return suggested;
      return {
        id: plan.id, sets: sets + less,
        amount: plan.range ?? (isHeld(plan.id) ? [plan.preset.seconds!] : suggested.amount),
        // Circuits have a short rest because the exercises take turns. Here every exercise is done to the end first.
        rest: workout.circuit || plan.circuit ? suggested.rest : plan.rest,
      };
    });
    return exercises.length ? [{ day: days[i], name: nameToSave(workout.name), exercises }] : [];
  });
}

/** Reads a saved program. Exercises that the site no longer has are dropped. */
export function readOwnDays(value: unknown): OwnDay[] {
  if (!Array.isArray(value)) return [];
  return (value as OwnDay[]).map((d) => ({ ...d, exercises: d.exercises.filter((e) => known.has(e.id)) })).filter((d) => d.exercises.length);
}

/** Moves a workout to another weekday. When that day has one too, they change places. */
export const moveDay = (days: OwnDay[], from: number, to: number): OwnDay[] =>
  days.map((d) => (d.day === from ? { ...d, day: to } : d.day === to ? { ...d, day: from } : d));
