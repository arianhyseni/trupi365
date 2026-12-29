import { ExerciseLibrary } from '../components/ExerciseLibrary';
import { OneRepMax } from '../components/OneRepMax';
import { useSportColor } from '../lib/useSportColor';

export function ExercisesPage({ all }: { all?: boolean }) {
  // The moving figures are drawn in the fitness color.
  useSportColor('fitness');
  return (
    <>
      <ExerciseLibrary all={all} />
      <section className="week-part"><OneRepMax /></section>
    </>
  );
}
