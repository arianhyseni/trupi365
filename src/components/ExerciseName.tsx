import { exercises } from '../data/exercises';
import { programExercises } from '../data/fitnessProgram';

// Saved workouts keep only the Albanian name, so the English one is found by it.
const english = new Map([...Object.values(exercises), ...Object.values(programExercises)].map((e) => [e.name, e.english]));

/** The Albanian name of an exercise, with the English one below it. */
export function ExerciseName({ name }: { name: string }) {
  const other = english.get(name);
  if (!other) return name;
  return (
    <>
      {/* Some names end with the English one in brackets, which is not needed twice. */}
      {name.replace(/ \([^)]*\)$/, '')}
      <small className="english-name" lang="en">{other}</small>
    </>
  );
}
