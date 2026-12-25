import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { BodyMap } from '../components/BodyMap';
import { Choice, sexOptions } from '../components/Choice';
import { ExerciseName } from '../components/ExerciseName';
import { FigurePlayer } from '../components/FigurePlayer';
import { exerciseDetails, type ExerciseDetail } from '../data/exerciseDetails';
import { groupNames } from '../data/exercises';
import { figures } from '../data/figures';
import { library, type LibraryExercise } from '../data/library';
import { levelsOf, type Sex } from '../data/muscles';
import { muscleList } from '../lib/search';
import { useSportColor } from '../lib/useSportColor';
import { NotFoundPage } from './NotFoundPage';

export function ExercisePage() {
  const { slug = '' } = useParams();
  const exercise = library.find((e) => e.slug === slug);
  if (!exercise) return <NotFoundPage />;
  return <ExerciseView key={slug} exercise={exercise} detail={exerciseDetails[slug]} />;
}

/** Every exercise shows its movement and muscles. Some also have written details. */
function ExerciseView({ exercise, detail }: { exercise: LibraryExercise; detail?: ExerciseDetail }) {
  const [sex, setSex] = useState<Sex>('f');
  // The moving figures are drawn in the fitness color.
  useSportColor('fitness');
  const figure = figures[exercise.id];
  const levels = levelsOf(exercise);

  return (
    <>
      <title>{`${exercise.name}, Trupi365`}</title>

      <section className="exercise-hero gutter">
        <div className="container">
          <nav className="breadcrumb" aria-label="Vendndodhja">
            <Link to="/ushtrimet">Të gjitha ushtrimet</Link> / {groupNames[exercise.group]}
          </nav>
          <div className="exercise-hero__top">
            <h1><ExerciseName name={exercise.name} /></h1>
            <ul><li>{detail?.equipment ?? exercise.equipment}</li>{detail && <li>{detail.audience}</li>}</ul>
          </div>
          <div className="exercise-hero__columns">
            {figure && <FigurePlayer figure={figure} name={exercise.name} phaseNames={detail?.phaseNames} />}
            <div className="exercise-muscles">
              <h2>Muskujt që punojnë</h2>
              <div className="body-pair">
                <BodyMap sex={sex} side="front" levels={levels} />
                <BodyMap sex={sex} side="back" levels={levels} />
              </div>
              <div>
                {exercise.main.length > 0 && <p><b className="accent-text">Kryesorët:</b> {muscleList(exercise.main).toLowerCase()}</p>}
                {exercise.helping.length > 0 && <p><b>Ndihmës:</b> {muscleList(exercise.helping).toLowerCase()}</p>}
                <Choice hideLabel label="Trupi" options={sexOptions} value={sex} onChange={setSex} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {detail && <Details detail={detail} />}
    </>
  );
}

function Details({ detail }: { detail: ExerciseDetail }) {
  const [level, setLevel] = useState(0);
  const dose = detail.doses[level];
  return (
    <>
      <section className="section gutter">
        <div className="container columns">
          <div className="columns__wide">
            <h2 className="title">Si bëhet</h2>
            <ol className="steps">
              {detail.steps.map((s) => <li key={s.title}><div><h3>{s.title}</h3><p>{s.text}</p></div></li>)}
            </ol>
          </div>
          <div>
            <h2 className="title">Sa duhet të bësh</h2>
            <Choice hideLabel label="Niveli" options={detail.doses.map((d, value) => ({ value, label: d.level }))} value={level} onChange={setLevel} />
            <div className="dose" aria-live="polite">
              <b>{dose.dose}</b>
              <p>{dose.note}</p>
              <p>Pushim mes serive: <strong>{dose.rest}</strong></p>
            </div>
            <p>{detail.effort}</p>
          </div>
        </div>
      </section>

      <section className="section gutter">
        <div className="container">
          <h2 className="title">Tri gabimet që shohim më shpesh</h2>
          <ul className="mistakes">
            {detail.mistakes.map((m) => <li key={m.title}><h3>{m.title}</h3><p><b className="accent-text">Rregullo:</b> {m.fix}</p></li>)}
          </ul>
          <p className="lead"><b>Nëse ndien dhimbje të mprehtë, ndalo.</b> Lodhja e muskulit është normale, dhimbja në gju ose në shpinë jo. Nëse vazhdon, shko te mjeku.</p>
        </div>
      </section>

      <section className="section gutter">
        <div className="container">
          <h2 className="title">Nuk të përshtatet? Ndërroje</h2>
          <ul className="swaps">
            {detail.swaps.map((s) => <li key={s.kind}><b className="accent-text">{s.kind}</b><div><h3>{s.name}</h3><p>{s.text}</p></div></li>)}
          </ul>
        </div>
      </section>
    </>
  );
}
