import { exerciseDetails } from '../data/exerciseDetails';
import { exercises, type Exercise } from '../data/exercises';
import { programExercises, type ProgramExercise } from '../data/fitnessProgram';
import { plans, workouts, type DaysPerWeek, type Place } from '../data/plans';
import { amountText, workoutMinutes, type ProgramWorkout } from './program';
import type { WorkoutSets } from './volume';

export interface WeekExercise extends WorkoutSets {
  name: string;
  /** Set for exercises that have their own page. */
  link?: string;
  detail?: string;
  dose: string;
}

/** One workout, ready to show. */
export interface WeekWorkout {
  name: string;
  /** How to do the workout, above the exercises. */
  intro: string[];
  exercises: WeekExercise[];
}

const linkTo = (slug?: string) => (slug && exerciseDetails[slug] ? `/ushtrimet/${slug}` : undefined);

/** The sample week, for sports whose own program is not written yet. */
export function sampleWeek(place: Place, days: DaysPerWeek): WeekWorkout[] {
  return plans[place][days].map((id) => ({
    name: workouts[id].name,
    intro: [],
    exercises: workouts[id].exercises.map((exerciseId) => {
      const { name, slug, equipment, dose, sets, main, helping }: Exercise = exercises[exerciseId];
      return { name, link: linkTo(slug), detail: equipment, dose, sets, main, helping };
    }),
  }));
}

export function programWeek(program: ProgramWorkout[]): WeekWorkout[] {
  return program.map((workout) => {
    const { name, circuit, warmUp, coolDown, items } = workout;
    const extra = coolDown ? `ngrohjen (${warmUp}\u00a0min) dhe qetësimin (${coolDown}\u00a0min)` : `ngrohjen (${warmUp}\u00a0min)`;
    const intro = [`Rreth ${workoutMinutes(workout)} minuta, bashkë me ${extra}.`];
    if (circuit) intro.push(`Bëji ushtrimet radhazi, me ${items[0].rest} sekonda pushim pas secilit. Përsërite rrethin ${items[0].sets} herë.`);
    return {
      name,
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
        };
      }),
    };
  });
}
