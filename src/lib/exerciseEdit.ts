import type { ExerciseEdit } from '../account/exerciseEdits';
import { lang } from '../i18n';
import { wordingOf } from '../i18n/wording';
import type { LibraryExercise } from '../data/library';

/** The exercise with the names the trainer gave it in the admin panel. */
export function withEdit(exercise: LibraryExercise, edit: ExerciseEdit | undefined): LibraryExercise {
  const english = edit?.english ?? exercise.english;
  const albanian = wordingOf(exercise.original);
  return { ...exercise, name: lang === 'en' ? english : albanian, english, albanian };
}

/** The steps in the language of the page. They are typed one per line. */
export const stepLines = (edit: ExerciseEdit | undefined): string[] =>
  ((lang === 'en' ? edit?.english_steps : edit?.steps) ?? '').split('\n').map((line) => line.trim()).filter(Boolean);
