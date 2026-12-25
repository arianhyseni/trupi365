import { ExerciseLibrary } from '../components/ExerciseLibrary';
import { OneRepMax } from '../components/OneRepMax';
import { useSportColor } from '../lib/useSportColor';

export function ExercisesPage() {
  // The moving figures are drawn in the fitness color.
  useSportColor('fitness');
  return (
    <>
      <title>Ushtrimet, Trupi365</title>
      <ExerciseLibrary />
      <section className="section gutter"><div className="container"><OneRepMax /></div></section>
    </>
  );
}
