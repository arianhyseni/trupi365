import type { Profile, SavedHealth } from '../account/options';
import { exercises, type Exercise, type ExerciseId } from '../data/exercises';
import { programExercises, type ProgramExercise } from '../data/fitnessProgram';
import { programSlug } from '../data/library';
import { libraryId, programIdOf, programLogging } from '../data/logging';
import { plans, workoutName, workouts, type DaysPerWeek, type Place } from '../data/plans';
import { classLog, aerobicsMuscles } from '../data/aerobicsProgram';
import { WALK_DAY, buildAerobicsProgram, classDays, type AerobicsClass } from './aerobics';
import { todayIso } from './date';
import { amountText, buildFitnessProgram, workoutMinutes, type ProgramItem, type ProgramWorkout } from './program';
import type { ExercisePlan, SavedWorkout } from './training';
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
}

/** One workout, ready to show. */
export interface WeekWorkout {
  name: string;
  circuit: boolean;
  /** How to do the workout, above the exercises. */
  intro: string[];
  exercises: WeekExercise[];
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
  return plans[place][days].map((id) => ({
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

export function programWeek(program: ProgramWorkout[]): WeekWorkout[] {
  return program.map((workout) => {
    const { circuit, warmUp, coolDown, items } = workout;
    const extra = coolDown ? t('ngrohjen ({warmUp}\u00a0min) dhe zgjatjen në fund ({coolDown}\u00a0min)', { warmUp, coolDown }) : t('ngrohjen ({warmUp}\u00a0min)', { warmUp });
    const intro = [t('Rreth {workout} minuta, bashkë me {extra}. Ngrohu me lëvizje të lehta dhe një seri të lehtë.', { workout: workoutMinutes(workout), extra })];
    if (circuit) intro.push(t('Bëji ushtrimet radhazi, me {rest} sekonda pushim pas secilit. Përsërite rrethin {sets} herë.', { rest: items[0].rest, sets: items[0].sets }));
    return {
      name: workoutName(workout.name),
      circuit,
      intro,
      exercises: items.map((item) => {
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
      }),
    };
  });
}

/** What is written down for a class: the time of the aerobics and of the floor part. */
export function classPlans({ parts, floor }: AerobicsClass): ExercisePlan[] {
  const plan = (id: keyof typeof classLog, minutes: number): ExercisePlan =>
    ({ id, name: t(classLog[id]), kind: 'clock', optionalWeight: false, perSide: false, target: `${minutes}\u00a0min`, preset: { seconds: minutes * 60 }, rest: 0, sets: 1 });
  return [plan('aerobics', parts.warmUp + parts.aerobics), ...(floor.length ? [plan('aerobics-floor', parts.floor)] : [])];
}

export const className = ({ hiLo }: Pick<AerobicsClass, 'hiLo'>) => (hiLo ? t('Orë Hi-Lo') : t('Orë aerobie'));

/** One class for each training day, and fast walking on the fourth. */
export function aerobicsWeek(lesson: AerobicsClass, days: DaysPerWeek): WeekWorkout[] {
  const [aerobics] = classPlans(lesson);
  const workout: WeekWorkout = {
    name: className(lesson),
    circuit: false,
    intro: [],
    exercises: [
      { name: aerobics.name, link: '', dose: aerobics.target, sets: 0, ...aerobicsMuscles, plan: aerobics },
      ...lesson.floor.map((item) => {
        const { name, main, helping }: ProgramExercise = programExercises[item.id];
        return { name, link: linkTo(programSlug(item.id)), dose: `${item.sets} × ${amountText(item)}`, sets: item.sets, main, helping, plan: programPlan(item) };
      }),
    ],
  };
  const week = Array.from({ length: classDays(days) }, () => workout);
  if (days > week.length) week.splice(WALK_DAY, 0, { name: t('Ecje e shpejtë'), circuit: false, intro: [], exercises: [] });
  return week;
}

/** Members who should ask a doctor or a specialist first can't start a workout from the site. */
export const mayTrain = (health: SavedHealth | null) => !health?.pregnancy && (!health?.needs_doctor || health.doctor_agreed);

/** The workouts this member can start. Empty when they have none. */
export function memberWorkouts(profile: Profile, health: SavedHealth | null, history: SavedWorkout[]): WeekWorkout[] {
  if (!mayTrain(health)) return [];
  if (profile.sport === 'aerobics') {
    const program = buildAerobicsProgram(profile, health, { today: todayIso(), workouts: history });
    if (program.status !== 'ready') return [];
    return [program.class, program.hiLo].flatMap((lesson) => (lesson ? [{
      name: className(lesson), circuit: false, intro: [],
      exercises: classPlans(lesson).map((plan) => ({ name: plan.name, link: '', dose: plan.target, sets: 0, main: [], helping: [], plan })),
    }] : []));
  }
  if (profile.sport !== 'fitness') return sampleWeek(profile.place, profile.days_per_week);
  const program = buildFitnessProgram(profile, health, { today: todayIso(), workouts: history });
  return program.status === 'ready' ? programWeek(program.workouts) : [];
}
