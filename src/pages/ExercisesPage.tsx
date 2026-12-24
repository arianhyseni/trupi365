import { ExerciseLibrary } from '../components/ExerciseLibrary';
import { OneRepMax } from '../components/OneRepMax';

export function ExercisesPage() {
  return (
    <>
      <title>Ushtrimet, Trupi365</title>
      <ExerciseLibrary />
      <section className="section gutter"><div className="container"><OneRepMax /></div></section>
    </>
  );
}
