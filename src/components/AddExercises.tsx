import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useExerciseEdits } from '../account/exerciseEdits';
import { labelOf, levels, type SavedHealth } from '../account/options';
import { bodyAreas } from '../data/bodyAreas';
import { muscleNames, type Muscle } from '../data/muscles';
import { withEdit } from '../lib/exerciseEdit';
import { MOST_OWN_EXERCISES, MY_EXERCISES, mayAdd, meantFor, memberLibrary, missingEquipment, ownLibrary } from '../lib/ownProgram';
import type { Stage } from '../lib/program';
import { exercisesOfArea, searchExercises } from '../lib/search';
import { ExerciseNames } from './ExerciseName';
import { ExerciseStill } from './ExerciseStill';
import { Sheet } from './Sheet';
import { t } from '../i18n';

interface Props {
  /** The exercises that the workout already has. */
  added: string[];
  /** Muscles that the program trains too little so far. */
  missing: Set<Muscle>;
  /** The most exercises that fit in the workout. */
  most?: number;
  /** Exercises that can't be taken out here. */
  fixed?: string[];
  stage: Stage;
  health: SavedHealth | null;
  onToggle: (id: string) => void;
  onClose: () => void;
}

const areas = bodyAreas.filter((a) => a.muscles.length);

/** Adds exercises to a workout, by part of the body or by name. */
export function AddExercises({ added, missing: lacking, most = MOST_OWN_EXERCISES, fixed = [], stage, health, onToggle, onClose }: Props) {
  const [area, setArea] = useState(areas[0]);
  const [query, setQuery] = useState('');
  const inputId = useId();
  const edits = useExerciseEdits();
  const { pathname } = useLocation();
  const suitable = ownLibrary.filter((e) => mayAdd(e.id, stage, health));
  const mine = memberLibrary();
  const shown = [...mine, ...suitable.filter((e) => !edits.get(e.id)?.hidden).map((e) => withEdit(e, edits.get(e.id)))];
  const searching = query.trim() !== '';
  const listed = (searching ? searchExercises(shown, query) : exercisesOfArea(shown, area)).map((exercise) => {
    const missing = missingEquipment(exercise.id, stage);
    const from = meantFor(exercise.id, stage);
    const fills = exercise.main.filter((m) => lacking.has(m)).map((m) => muscleNames[m].toLowerCase());
    return { exercise, missing, from, fills, later: mine.includes(exercise) ? -1 : (missing ? 4 : 0) + (from ? 2 : 0) + (fills.length ? 0 : 1) };
  });
  // First what the member can do right away, and of that what the program lacks.
  listed.sort((a, b) => a.later - b.later);
  const full = added.length >= most;

  return (
    <Sheet title={t('Shto ushtrime')} subtitle={<span className="muted" role="status">{t('U shtuan {count} nga {most} ushtrime', { count: added.length, most })}</span>} className="sheet--add" onClose={onClose}>
      <div className="field">
        <label className="visually-hidden" htmlFor={inputId}>{t('Kërko ushtrim ose muskul')}</label>
        <input id={inputId} type="search" value={query} placeholder={t('Kërko ushtrim ose muskul')} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="add__areas" role="group" aria-label={t('Çfarë do të stërvitësh?')}>
        {areas.map((a) => (
          <button key={a.id} type="button" aria-pressed={!searching && a === area} onClick={() => { setArea(a); setQuery(''); }}>
            <img src={a.image} alt="" width="360" height="360" />{a.name}
          </button>
        ))}
      </div>
      {listed.length === 0 && <p role="status">{t('Nuk u gjet asgjë. Provo një muskul, p.sh. supet.')}</p>}
      <ul className="add__list">
        {listed.map(({ exercise, missing, from, fills }) => {
          const on = added.includes(exercise.id);
          return (
            <li key={exercise.id}>
              <ExerciseStill id={exercise.id} />
              <span>
                <b><ExerciseNames {...exercise} /></b>
                {mine.includes(exercise) && <small>{t('Ushtrimi im')}</small>}
                {fills.length > 0 && <small className="add__fills">{t('Të mungon: {muscles}', { muscles: fills.join(', ') })}</small>}
                {missing && <small>{t('Duhet: {equipment}', { equipment: missing })}</small>}
                {from && <small>{t('Për nivelin: {level}', { level: labelOf(levels, from).toLowerCase() })}</small>}
              </span>
              <button type="button" aria-pressed={on} aria-label={t('Shto: {name}', { name: exercise.name })} disabled={on ? fixed.includes(exercise.id) : full} onClick={() => onToggle(exercise.id)}>{on ? '✓' : '+'}</button>
            </li>
          );
        })}
      </ul>
      <Link className="button button--quiet add__own" to={MY_EXERCISES} state={{ back: pathname }}>{t('Krijo ushtrimin tënd')}</Link>
      {suitable.length < ownLibrary.length && <p className="muted">{t('Disa ushtrime nuk shfaqen, sepse nuk u përshtaten përgjigjeve të tua për shëndetin ose moshës.')}</p>}
    </Sheet>
  );
}
