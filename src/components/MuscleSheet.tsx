import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useExerciseEdits } from '../account/exerciseEdits';
import { figures } from '../data/figures';
import { library, type LibraryExercise } from '../data/library';
import { muscleInfo } from '../data/muscleInfo';
import { muscleNames, type Muscle } from '../data/muscles';
import { withEdit } from '../lib/exerciseEdit';
import { exercisesFor } from '../lib/search';
import { formatNumber } from '../lib/text';
import { ExerciseNames } from './ExerciseName';

const pageOf = (exercise: LibraryExercise) => `/ushtrimet/${exercise.slug}`;

interface Props {
  muscle: Muscle;
  /** The chosen day, or the whole week. */
  period: string;
  /** Sets for this muscle in that period. */
  sets: number;
  /** Swimming works the muscle in that period. It has no sets. */
  swims: boolean;
  /** The pages of the exercises in the member's week. */
  weekLinks: ReadonlySet<string>;
  onClose: () => void;
}

/** What a muscle is called, what it does, and the exercises that train it. */
export function MuscleSheet({ muscle, period, sets, swims, weekLinks, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const edits = useExerciseEdits();
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);

  const shown = library.filter((e) => !edits.get(e.id)?.hidden).map((e) => withEdit(e, edits.get(e.id)));
  // The exercises the member already does come first.
  const inWeek = (e: LibraryExercise) => weekLinks.has(pageOf(e));
  const { main, helping } = exercisesFor(shown.sort((a, b) => Number(inWeek(b)) - Number(inWeek(a))), muscle);
  const { latin, text } = muscleInfo[muscle];

  return (
    // A click on the dialog itself, not on something in it, is a click beside the sheet.
    <dialog ref={dialog} className="muscle-sheet" aria-labelledby="muscle-name" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="muscle-sheet__top">
        <div>
          <h2 id="muscle-name">{muscleNames[muscle]}</h2>
          <p lang="la">{latin}</p>
        </div>
        <button type="button" className="button button--quiet" onClick={() => dialog.current?.close()}>Mbyll</button>
      </div>
      <div className="muscle-sheet__body">
        <p>{text}</p>
        <p className="muscle-sheet__sets">
          {period}: <b>{sets === 0 && swims ? 'punon gjatë notit' : `${formatNumber(sets)} seri`}</b>
          {!Number.isInteger(sets) && <small>Kur muskuli vetëm ndihmon, seria numërohet gjysmë.</small>}
        </p>
        {main.length > 0 && <ExerciseLinks title="Ushtrimet kryesore" exercises={main} inWeek={inWeek} />}
        {helping.length > 0 && <ExerciseLinks title="Ushtrime ku ndihmon" exercises={helping} inWeek={inWeek} />}
        {main.length + helping.length === 0 && <p className="muscle-sheet__sets">Ende nuk kemi ushtrime për këtë muskul.</p>}
      </div>
    </dialog>
  );
}

const FIRST = 5;

function ExerciseLinks({ title, exercises, inWeek }: { title: string; exercises: LibraryExercise[]; inWeek: (e: LibraryExercise) => boolean }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <h3>{title}</h3>
      <ul>
        {(all ? exercises : exercises.slice(0, FIRST)).map((e) => (
          <li key={e.id}>
            <Link to={pageOf(e)}>
              {figures[e.id] && <img src={figures[e.id]!.still} alt="" width="440" height="550" loading="lazy" />}
              <span>
                <b><ExerciseNames {...e} /></b>
                {inWeek(e) && <span className="muscle-sheet__week">Në javën tënde</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {!all && exercises.length > FIRST && (
        <button type="button" className="button button--quiet muscle-sheet__more" onClick={() => setAll(true)}>Shfaq të gjitha ({exercises.length})</button>
      )}
    </>
  );
}
