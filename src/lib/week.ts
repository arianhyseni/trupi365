import { hasFitnessProgram, type Profile, type SavedHealth } from '../account/options';
import { exercises, type Exercise, type ExerciseId } from '../data/exercises';
import { programExercises, type ProgramExercise, type Slot } from '../data/fitnessProgram';
import { library, programSlug } from '../data/library';
import { libraryId, programIdOf, programLogging } from '../data/logging';
import { plans, workoutName, workouts, type DaysPerWeek, type FewDays, type Place } from '../data/plans';
import { classLog, aerobicsMuscles } from '../data/aerobicsProgram';
import { WALK_DAY, buildAerobicsProgram, classDays, type AerobicsClass } from './aerobics';
import { todayIso } from './date';
import { moves, type Move, type MoveId } from '../data/hiitProgram';
import { buildHiitProgram, intervalMinutes, type HiitClass } from './hiit';
import { buildFunctionalProgram, functionalDays, roundRest, type FunctionalWorkout } from './functional';
import { amountText, buildFitnessProgram, workoutMinutes, type ProgramItem, type ProgramWorkout } from './program';
import type { ExercisePlan, SavedWorkout } from './training';
import { hiitDays } from './trainingDays';
import type { WorkoutSets } from './volume';
import { t } from '../i18n';

export interface WeekExercise extends WorkoutSets {
  name: string;
  /** The page of the exercise. */
  link: string;
  detail?: string;
  dose: string;
  /** How it is trained and written down. */
  plan: ExercisePlan;
  /** Its place in the program of the site, or what the member added. Only for exercises that the member can change. */
  spot?: [Slot, number] | { added: string };
}

/** One workout, ready to show. */
export interface WeekWorkout {
  name: string;
  circuit: boolean;
  /** How to do the workout, above the exercises. */
  intro: string[];
  exercises: WeekExercise[];
  /** Minutes for as many rounds as possible. */
  timed?: number;
  /** The whole workout in minutes, and what of it is before and after the exercises. Not for walks and the sample week. */
  time?: { minutes: number; warmUp: number; coolDown: number };
}

/** The sample week has no approved rest times. Members can change the rest while it runs. */
const SAMPLE_REST = 60;

const linkTo = (slug: string) => `/ushtrimet/${slug}`;

/** Reads a dose of the sample week, such as "3 × 8 për këmbë", "4 × 40 s" or "200 m". */
export function samplePlan(id: ExerciseId): ExercisePlan {
  const { name, dose, equipment }: Exercise = exercises[id];
  const match = /^(?:(\d+) × )?(\d+)(–\d+)?( s| m| .+)?$/.exec(dose);
  if (!match) throw new Error(`Unknown dose: ${dose}`);
  const [, sets = '1', amount, upTo = '', unit] = match;
  const twin = programIdOf(id);
  const own = twin ? programLogging(twin) : { kind: equipment === t('Pesha dore') ? 'weight' as const : 'reps' as const, optionalWeight: false };
  const kind = unit === ' s' ? 'time' : unit === ' m' ? 'distance' : own.kind;
  const field = kind === 'time' ? 'seconds' : kind === 'distance' ? 'meters' : 'reps';
  return {
    id: libraryId(id), name, kind, optionalWeight: own.optionalWeight, perSide: unit !== undefined && unit !== ' s' && unit !== ' m',
    target: amount + upTo + (kind === 'time' || kind === 'distance' ? unit : ''),
    preset: upTo ? {} : { [field]: Number(amount) },
    rest: SAMPLE_REST, sets: Number(sets),
  };
}

/** The sample week, for sports whose own program is not written yet. */
export function sampleWeek(place: Place, days: DaysPerWeek): WeekWorkout[] {
  return plans[place][Math.min(days, 4) as FewDays].map((id) => ({
    name: workoutName(workouts[id].name),
    circuit: false,
    intro: [],
    exercises: workouts[id].exercises.map((exerciseId) => {
      const { name, slug, equipment, dose, sets, main, helping }: Exercise = exercises[exerciseId];
      return { name, link: linkTo(slug), detail: equipment, dose, sets, main, helping, plan: samplePlan(exerciseId) };
    }),
  }));
}

export function programPlan(item: ProgramItem): ExercisePlan {
  const { id, slot, sets, amount, unit, perSide, rest } = item;
  return {
    id, slot, sets, perSide, rest, ...programLogging(id),
    name: programExercises[id].name,
    target: amountText(item),
    range: unit === 'reps' && amount.length === 2 ? amount : undefined,
    preset: amount.length === 1 ? { [unit]: amount[0] } : {},
  };
}

export const introOf = ({ minutes, warmUp, coolDown }: NonNullable<WeekWorkout['time']>) => t('Rreth {workout} minuta, bashkë me {extra}. Ngrohu me lëvizje të lehta dhe një seri të lehtë.', {
  workout: minutes, extra: coolDown ? t('ngrohjen ({warmUp}\u00a0min) dhe zgjatjen në fund ({coolDown}\u00a0min)', { warmUp, coolDown }) : t('ngrohjen ({warmUp}\u00a0min)', { warmUp }),
});

export function weekExercise(item: ProgramItem, circuit: boolean): WeekExercise {
  const exercise: ProgramExercise = programExercises[item.id];
  return {
    name: exercise.name,
    link: linkTo(programSlug(item.id)),
    detail: [item.perSide && t('Për çdo anë'), !circuit && t('Pushim {rest} s', { rest: item.rest })].filter(Boolean).join('. '),
    dose: circuit ? amountText(item) : `${item.sets} × ${amountText(item)}`,
    sets: item.sets,
    main: exercise.main,
    helping: exercise.helping,
    plan: programPlan(item),
  };
}

export function programWeek(program: ProgramWorkout[]): WeekWorkout[] {
  return program.map((workout) => {
    const { circuit, items, warmUp, coolDown } = workout;
    const time = { minutes: workoutMinutes(workout), warmUp, coolDown };
    const intro = [introOf(time)];
    if (circuit) intro.push(t('Bëji ushtrimet radhazi, me {rest} sekonda pushim pas secilit. Përsërite rrethin {sets} herë.', { rest: items[0].rest, sets: items[0].sets }));
    return { name: workoutName(workout.name), circuit, intro, time, exercises: items.map((item) => weekExercise(item, circuit)) };
  });
}

/** Functional training: big exercises first, then rounds. */
export function functionalWorkouts(program: FunctionalWorkout[]): WeekWorkout[] {
  return program.map((workout) => {
    const { name, minutes, warmUp, coolDown, strength, round, timed } = workout;
    const time = { minutes, warmUp, coolDown };
    const [{ rest, sets }] = round;
    const intro = [introOf(time)];
    if (strength.length) intro.push(t('Bëji të gjitha seritë e forcës, pastaj rrethin.'));
    intro.push(timed
      ? t('Rrethi sot është me kohë: bëj sa më shumë rrethe të mira në {timed} minuta. Pusho kur të duhet dhe mos e prish teknikën.', { timed })
      : t('Bëji ushtrimet e rrethit radhazi, me {rest} sekonda pushim pas secilit dhe {between} sekonda mes rretheve. Përsërite {sets} herë.', { rest, between: roundRest(round), sets }));
    return {
      name: workoutName(name), circuit: false, intro, time, ...(timed && { timed }),
      exercises: [
        ...strength.map((item) => weekExercise(item, false)),
        ...round.map((item) => {
          const exercise = weekExercise(item, true);
          // Against the clock, the next round only comes when one is done.
          const plan = { ...exercise.plan, circuit: { roundRest: roundRest(round) }, ...(timed && { sets: 1, rest: 0 }) };
          return { ...exercise, plan };
        }),
      ],
    };
  });
}

/** One workout for each training day, and fast walking on the fourth. */
export function functionalWeek(program: FunctionalWorkout[], days: DaysPerWeek): WeekWorkout[] {
  const week = functionalWorkouts(program);
  if (days > functionalDays(days)) week.splice(WALK_DAY, 0, walk());
  return week;
}

const clockPlan = (id: keyof typeof classLog, minutes: number, moves?: string[]): ExercisePlan =>
  ({ id, ...(moves && { moves }), name: t(classLog[id]), kind: 'clock', optionalWeight: false, perSide: false, target: `${minutes}\u00a0min`, preset: { seconds: minutes * 60 }, rest: 0, sets: 1 });

/** What is written down for a class: the time of the aerobics and of the floor part. */
export const classPlans = ({ parts, floor }: AerobicsClass): ExercisePlan[] =>
  [clockPlan('aerobics', parts.warmUp + parts.aerobics), ...(floor.length ? [clockPlan('aerobics-floor', parts.floor, floor.map((e) => e.id))] : [])];

export const hiitPlans = ({ parts, rounds, floor }: HiitClass): ExercisePlan[] =>
  [clockPlan('hiit', parts.warmUp + intervalMinutes(parts.rounds), [...new Set(rounds.flat())]), ...(floor.length ? [clockPlan('hiit-floor', parts.floor, floor.map((e) => e.id))] : [])];

export const hiitName = ({ jumps }: Pick<HiitClass, 'jumps'>) => (jumps ? t('Orë HIIT me kërcime') : t('Orë HIIT'));

export const floorExercise = (item: ProgramItem): WeekExercise => {
  const { name, main, helping }: ProgramExercise = programExercises[item.id];
  return { name, link: linkTo(programSlug(item.id)), dose: `${item.sets} × ${amountText(item)}`, sets: item.sets, main, helping, plan: programPlan(item) };
};
const walk = (): WeekWorkout => ({ name: t('Ecje e shpejtë'), circuit: false, intro: [], exercises: [] });

/** One workout for each training day. When there are fewer strength workouts, walking takes every second day. */
export function fitnessWeek(program: ProgramWorkout[], days: DaysPerWeek): WeekWorkout[] {
  const strength = programWeek(program);
  if (strength.length === days) return strength;
  return Array.from({ length: days }, (_, i) => (i % 2 ? walk() : strength[i / 2]));
}

/** Days a week that a member can write down a workout for. Walking days are not written down. */
export const plannedDays = (profile: Profile, health: SavedHealth | null, history: SavedWorkout[]): number =>
  ((hasFitnessProgram(profile.sport) || profile.sport === 'crossfit') && memberWorkouts(profile, health, history).length) || profile.days_per_week;

/** Two HIIT classes with other days between them. Strength fills those days, or walking when pain rules it out. */
export function hiitWeek(lesson: HiitClass, strength: ProgramWorkout[], days: number[]): WeekWorkout[] {
  const times = new Map<MoveId, number>();
  for (const id of lesson.rounds.flat()) times.set(id, (times.get(id) ?? 0) + 1);
  const hiit: WeekWorkout = {
    name: hiitName(lesson), circuit: false, intro: [], time: { ...lesson.parts, minutes: lesson.minutes },
    exercises: [
      ...[...times].map(([id, sets]): WeekExercise => {
        const { name, main, helping, step }: Move = moves[id];
        const page = library.find((e) => e.id === id);
        return {
          name, main, helping, link: page ? linkTo(page.slug) : '', dose: `${lesson.work}\u00a0s`, sets: step ? 0 : sets,
          plan: { id, name, kind: 'time', optionalWeight: false, perSide: false, target: `${lesson.work}\u00a0s`, preset: { seconds: lesson.work }, rest: lesson.rest, sets },
        };
      }),
      ...lesson.floor.map(floorExercise),
    ],
  };
  const others = programWeek(strength);
  const hard = hiitDays(days);
  return days.map((_, i) => (hard.includes(i) ? hiit : others.shift() ?? walk()));
}

export const isHiit = ({ name }: WeekWorkout) => name === hiitName({ jumps: false }) || name === hiitName({ jumps: true });

export const className = ({ hiLo }: Pick<AerobicsClass, 'hiLo'>) => (hiLo ? t('Orë Hi-Lo') : t('Orë aerobie'));

/** One class for each training day, and fast walking on the fourth. */
export function aerobicsWeek(lesson: AerobicsClass, days: DaysPerWeek): WeekWorkout[] {
  const [aerobics] = classPlans(lesson);
  const workout: WeekWorkout = {
    name: className(lesson),
    circuit: false,
    intro: [],
    time: { ...lesson.parts, minutes: lesson.minutes },
    exercises: [
      { name: aerobics.name, link: '', dose: aerobics.target, sets: 0, ...aerobicsMuscles, plan: aerobics },
      ...lesson.floor.map((item, i): WeekExercise => ({ ...floorExercise(item), spot: [item.slot, i] })),
    ],
  };
  const week = Array.from({ length: classDays(days) }, () => workout);
  if (days > week.length) week.splice(WALK_DAY, 0, walk());
  return week;
}

/** Members who should ask a doctor or a specialist first can't start a workout from the site. */
export const mayTrain = (health: SavedHealth | null) => !health?.pregnancy && (!health?.needs_doctor || health.doctor_agreed);

/** A class as it is written down later: only the time of each part. */
const classEntry = (name: string, classLogs: ExercisePlan[]): WeekWorkout => ({
  name, circuit: false, intro: [],
  exercises: classLogs.map((plan) => ({ name: plan.name, link: '', dose: plan.target, sets: 0, main: [], helping: [], plan })),
});

/** The workouts this member can start. Empty when they have none. */
export function memberWorkouts(profile: Profile, health: SavedHealth | null, history: SavedWorkout[]): WeekWorkout[] {
  if (!mayTrain(health)) return [];
  if (profile.sport === 'aerobics') {
    const program = buildAerobicsProgram(profile, health, { today: todayIso(), workouts: history });
    if (program.status !== 'ready') return [];
    return [program.class, program.hiLo].flatMap((lesson) => (lesson ? [classEntry(className(lesson), classPlans(lesson))] : []));
  }
  if (profile.sport === 'hiit') {
    const program = buildHiitProgram(profile, health, { today: todayIso(), workouts: history });
    if (program.status !== 'ready') return [];
    return [...[program.class, program.jumps].flatMap((lesson) => (lesson ? [classEntry(hiitName(lesson), hiitPlans(lesson))] : [])), ...programWeek(program.strength)];
  }
  if (profile.sport === 'crossfit') {
    const program = buildFunctionalProgram(profile, health, { today: todayIso(), workouts: history });
    return program.status === 'ready' ? functionalWorkouts(program.workouts) : [];
  }
  if (!hasFitnessProgram(profile.sport)) return sampleWeek(profile.place, profile.days_per_week);
  const program = buildFitnessProgram(profile, health, { today: todayIso(), workouts: history });
  return program.status === 'ready' ? programWeek(program.workouts) : [];
}
