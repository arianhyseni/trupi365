import { useExerciseEdits } from '../account/exerciseEdits';
import { library } from '../data/library';
import { withEdit } from '../lib/exerciseEdit';

// Saved workouts keep only the Albanian name, so the exercise is found by it.
const byName = new Map(library.map((e) => [e.name, e]));

/** The Albanian name of an exercise, with the English one below it. */
export function ExerciseName({ name }: { name: string }) {
  const edits = useExerciseEdits();
  const exercise = byName.get(name);
  return exercise ? <ExerciseNames {...withEdit(exercise, edits.get(exercise.id))} /> : name;
}

export function ExerciseNames({ name, english }: { name: string; english: string }) {
  return (
    <>
      {/* Some names end with the English one in brackets, which is not needed twice. */}
      {name.replace(/ \([^)]*\)$/, '')}
      <small className="english-name" lang="en">{english}</small>
    </>
  );
}
