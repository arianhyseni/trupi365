import { useExerciseEdits } from '../account/exerciseEdits';
import { classLog } from '../data/aerobicsProgram';
import { library } from '../data/library';
import { memberExercise } from '../data/memberExercises';
import { lang, t } from '../i18n';
import { withEdit } from '../lib/exerciseEdit';

const byId = new Map(library.map((e) => [e.id, e]));

/** Saved workouts keep the name of the language they were done in, so the name comes from the library when the exercise is still there. */
export const exerciseName = (id: string, saved: string) => byId.get(id)?.name ?? memberExercise(id)?.name ?? (id in classLog ? t(classLog[id as keyof typeof classLog]) : saved);

/** The Albanian name of an exercise, with the English one below it. In English, only the English one. */
export function ExerciseName({ id, name }: { id: string; name: string }) {
  const edits = useExerciseEdits();
  const exercise = byId.get(id);
  return exercise ? <ExerciseNames {...withEdit(exercise, edits.get(exercise.id))} /> : exerciseName(id, name);
}

export function ExerciseNames({ name, english }: { name: string; english: string }) {
  return (
    <>
      {/* Some names end with the English one in brackets, which is not needed twice. */}
      {name.replace(/ \([^)]*\)$/, '')}
      {lang === 'sq' && english && <small className="english-name" lang="en">{english}</small>}
    </>
  );
}
