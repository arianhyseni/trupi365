import { useState } from 'react';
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
import { Sheet } from './Sheet';
import { t } from '../i18n';

const pageOf = (exercise: LibraryExercise) => `/ushtrimet/${exercise.slug}`;

interface Props {
  muscle: Muscle;
  /** The chosen day, or the whole week. */
  period: string;
  /** Sets for this muscle in that period. */
  sets: number;
  /** For swimming and aerobics, which work the muscle but have no sets. */
  withoutSets?: string;
  /** The pages of the exercises in the member's week. */
  weekLinks: ReadonlySet<string>;
  onClose: () => void;
}

/** What a muscle is called, what it does, and the exercises that train it. */
export function MuscleSheet({ muscle, period, sets, withoutSets, weekLinks, onClose }: Props) {
  const edits = useExerciseEdits();

  const shown = library.filter((e) => !edits.get(e.id)?.hidden).map((e) => withEdit(e, edits.get(e.id)));
  // The exercises the member already does come first.
  const inWeek = (e: LibraryExercise) => weekLinks.has(pageOf(e));
  const { main, helping } = exercisesFor(shown.sort((a, b) => Number(inWeek(b)) - Number(inWeek(a))), muscle);
  const { latin, text } = muscleInfo[muscle];

  return (
    <Sheet title={muscleNames[muscle]} subtitle={<p lang="la">{latin}</p>} onClose={onClose}>
      <div className="muscle-sheet">
        <div>
          <p>{text}</p>
          <p className="muscle-sheet__sets">
            {period}: <b>{sets === 0 && withoutSets ? withoutSets : t('{sets} seri', { sets: formatNumber(sets) })}</b>
            {!Number.isInteger(sets) && <small>{t('Kur muskuli vetëm ndihmon, seria numërohet gjysmë.')}</small>}
          </p>
        </div>
        <div>
          {main.length > 0 && <ExerciseLinks title={t('Ushtrimet kryesore')} exercises={main} inWeek={inWeek} />}
          {helping.length > 0 && <ExerciseLinks title={t('Ushtrime ku ndihmon')} exercises={helping} inWeek={inWeek} />}
          {main.length + helping.length === 0 && <p className="muscle-sheet__sets">{t('Ende nuk kemi ushtrime për këtë muskul.')}</p>}
        </div>
      </div>
    </Sheet>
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
                {inWeek(e) && <span className="muscle-sheet__week">{t('Në javën tënde')}</span>}
              </span>
            </Link>
          </li>
        ))}
        {!all && exercises.length > FIRST && (
          <li>
            <button type="button" className="button button--quiet muscle-sheet__more" onClick={() => setAll(true)}>{t('Shfaq të gjitha ({count})', { count: exercises.length })}</button>
          </li>
        )}
      </ul>
    </>
  );
}
