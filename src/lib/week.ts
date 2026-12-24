import type { Profile, SavedHealth } from '../account/options';
import { exerciseDetails } from '../data/exerciseDetails';
import { exercises, type Exercise, type ExerciseId } from '../data/exercises';
import { programExercises, type ProgramExercise } from '../data/fitnessProgram';
import { libraryId, programIdOf, programLogging } from '../data/logging';
import { plans, workouts, type DaysPerWeek, type Place } from '../data/plans';
import { amountText, buildFitnessProgram, workoutMinutes, type ProgramItem, type ProgramWorkout } from './program';
import type { ExercisePlan } from './training';
import type { WorkoutSets } from './volume';

export interface WeekExercise extends WorkoutSets {
  name: string;
  /** Set for exercises that have their own page. */
  link?: string;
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

const linkTo = (slug?: string) => (slug && exerciseDetails[slug] ? `/ushtrimet/${slug}` : undefined);

/** Reads a dose of the sample week, such as "3 × 8 për këmbë", "4 × 40 s" or "200 m". */
export function samplePlan(id: ExerciseId): ExercisePlan {
  const { name, dose, equipment }: Exercise = exercises[id];
  const match = /^(?:(\d+) × )?(\d+)(–\d+)?( s| m| për këmbë)?$/.exec(dose);
  if (!match) throw new Error(`Unknown dose: ${dose}`);
  const [, sets = '1', amount, upTo = '', unit] = match;
  const twin = programIdOf(id);
  const own = twin ? programLogging(twin) : { kind: equipment === 'Dorëza' ? 'weight' as const : 'reps' as const, optionalWeight: false };
  const kind = unit === ' s' ? 'time' : unit === ' m' ? 'distance' : own.kind;
  const field = kind === 'time' ? 'seconds' : kind === 'distance' ? 'meters' : 'reps';
  return {
    id: libraryId(id), name, kind, optionalWeight: own.optionalWeight, perSide: unit === ' për këmbë',
    target: amount + upTo + (kind === 'time' || kind === 'distance' ? unit : ''),
    preset: upTo ? {} : { [field]: Number(amount) },
    rest: SAMPLE_REST, sets: Number(sets),
  };
}

/** The sample week, for sports whose own program is not written yet. */
export function sampleWeek(place: Place, days: DaysPerWeek): WeekWorkout[] {
  return plans[place][days].map((id) => ({
    name: workouts[id].name,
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
    preset: amount.length === 1 ? { [unit]: amount[0] } : {},
  };
}

export function programWeek(program: ProgramWorkout[]): WeekWorkout[] {
  return program.map((workout) => {
    const { name, circuit, warmUp, coolDown, items } = workout;
    const extra = coolDown ? `ngrohjen (${warmUp}\u00a0min) dhe qetësimin (${coolDown}\u00a0min)` : `ngrohjen (${warmUp}\u00a0min)`;
    const intro = [`Rreth ${workoutMinutes(workout)} minuta, bashkë me ${extra}.`];
    if (circuit) intro.push(`Bëji ushtrimet radhazi, me ${items[0].rest} sekonda pushim pas secilit. Përsërite rrethin ${items[0].sets} herë.`);
    return {
      name,
      circuit,
      intro,
      exercises: items.map((item) => {
        const exercise: ProgramExercise = programExercises[item.id];
        return {
          name: exercise.name,
          link: linkTo(exercise.slug),
          detail: [item.perSide && 'Për çdo anë', !circuit && `Pushim ${item.rest} s`].filter(Boolean).join('. '),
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

/** Members who should ask a doctor or a specialist first can't start a workout from the site. */
export const mayTrain = (health: SavedHealth | null) => !health?.pregnancy && (!health?.needs_doctor || health.doctor_agreed);

/** The workouts this member can start. Empty when they have none. */
export function memberWorkouts(profile: Profile, health: SavedHealth | null): WeekWorkout[] {
  if (!mayTrain(health)) return [];
  if (profile.sport !== 'fitness') return sampleWeek(profile.place, profile.days_per_week);
  const program = buildFitnessProgram(profile, health);
  return program.status === 'ready' ? programWeek(program.workouts) : [];
}
