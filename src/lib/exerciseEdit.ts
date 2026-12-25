import type { ExerciseEdit } from '../account/exerciseEdits';
import type { LibraryExercise } from '../data/library';

/** The exercise with the names the trainer gave it in the admin panel. */
export function withEdit(exercise: LibraryExercise, edit: ExerciseEdit | undefined): LibraryExercise {
  return { ...exercise, name: edit?.name ?? exercise.name, english: edit?.english ?? exercise.english };
}

/** The steps are typed one per line. */
export const stepLines = (steps: string | null | undefined): string[] =>
  (steps ?? '').split('\n').map((line) => line.trim()).filter(Boolean);
