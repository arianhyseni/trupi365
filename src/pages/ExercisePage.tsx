import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { BodyMap } from '../components/BodyMap';
import { Choice, sexOptions } from '../components/Choice';
import { SquatFigure } from '../components/SquatFigure';
import { exerciseDetails, type ExerciseDetail } from '../data/exerciseDetails';
import { exerciseList, groupNames, type Exercise } from '../data/exercises';
import { muscleNames, type Muscle, type Sex } from '../data/muscles';
import { NotFoundPage } from './NotFoundPage';

const figures = { gobletSquat: SquatFigure };

export function ExercisePage() {
  const { slug = '' } = useParams();
  const exercise = exerciseList.find((e) => e.slug === slug);
  const detail = exerciseDetails[slug];
  if (!exercise || !detail) return <NotFoundPage />;
  return <ExerciseView key={slug} exercise={exercise} detail={detail} />;
}

/** Muscles with full color are main muscles, the rest help. */
function musclesByRole(levels: ExerciseDetail['levels']) {
  const names = (main: boolean) =>
    (Object.keys(levels) as Muscle[])
      .filter((m) => (levels[m] === 1) === main)
      .map((m) => muscleNames[m].toLowerCase())
      .join(', ');
  return { main: names(true), helping: names(false) };
}

function ExerciseView({ exercise, detail }: { exercise: Exercise; detail: ExerciseDetail }) {
  const [sex, setSex] = useState<Sex>('f');
  const [level, setLevel] = useState(0);
  const Figure = figures[detail.figure];
  const muscles = musclesByRole(detail.levels);
  const dose = detail.doses[level];

  return (
    <>
      <title>{`${exercise.name}, Trupi365`}</title>

      <section className="exercise-hero gutter">
        <div className="container">
          <nav className="breadcrumb" aria-label="Vendndodhja">
            <Link to="/#ushtrimet">Të gjitha ushtrimet</Link> / {groupNames[exercise.group]}
          </nav>
          <div className="exercise-hero__top">
            <h1>{exercise.name}</h1>
            <ul><li>{detail.otherName}</li><li>{detail.equipment}</li><li>{detail.audience}</li></ul>
          </div>
          <div className="exercise-hero__columns">
            <Figure />
            <div className="exercise-muscles">
              <h2>Muskujt që punojnë</h2>
              <div className="body-pair">
                <BodyMap sex={sex} side="front" levels={detail.levels} />
                <BodyMap sex={sex} side="back" levels={detail.levels} />
              </div>
              <div>
                <p><b className="accent">Kryesorët:</b> {muscles.main}</p>
                <p><b>Ndihmës:</b> {muscles.helping}</p>
                <Choice onDark hideLabel label="Trupi" options={sexOptions} value={sex} onChange={setSex} />
              </div>
            </div>
          </div>
        </div>
      </section>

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

      <section className="section section--grey gutter">
        <div className="container">
          <h2 className="title">Tri gabimet që shohim më shpesh</h2>
          <ul className="mistakes">
            {detail.mistakes.map((m) => <li key={m.title}><h3>{m.title}</h3><p><b className="accent-text">Rregullo:</b> {m.fix}</p></li>)}
          </ul>
          <p className="lead"><b>Nëse ndien dhimbje të mprehtë, ndalo.</b> Lodhja e muskulit është normale, dhimbja në gju ose në shpinë jo. Nëse vazhdon, shko te mjeku.</p>
        </div>
      </section>

      <section className="section gutter">
        <div className="container columns">
          <div>
            <h2 className="title">Nuk të përshtatet? Ndërroje</h2>
            <ul className="swaps">
              {detail.swaps.map((s) => <li key={s.kind}><b className="accent-text">{s.kind}</b><div><h3>{s.name}</h3><p>{s.text}</p></div></li>)}
            </ul>
          </div>
          <div>
            <h2 className="title">Në foto</h2>
            <div className="photos">
              <div className="photo-slot">Foto: lart</div>
              <div className="photo-slot">Foto: poshtë</div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
