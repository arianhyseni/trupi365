import { useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import allMuscles from '../assets/muscles/all.webp';
import { useExerciseEdits } from '../account/exerciseEdits';
import { bodyAreas } from '../data/bodyAreas';
import { figures } from '../data/figures';
import { library, type LibraryExercise } from '../data/library';
import { levelsOf, muscleNames, type Muscle } from '../data/muscles';
import { withEdit } from '../lib/exerciseEdit';
import { exercisesOfArea, muscleList, searchExercises } from '../lib/search';
import { BodyMap } from './BodyMap';
import { Choice } from './Choice';
import { ExerciseNames } from './ExerciseName';
import { Icon } from './Icon';
import { Poster } from './Poster';
import { ReadyWorkoutCard } from './ReadyWorkoutCard';
import { t } from '../i18n';

const countText = (count: number) => (count === 1 ? t('1 ushtrim') : t('{count} ushtrime', { count }));

/** First the parts of the body, then the exercises of the chosen one. The choice is in the address, so the back button works. */
export function ExerciseLibrary() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const inputId = useId();
  const edits = useExerciseEdits();
  const shown = library.filter((e) => !edits.get(e.id)?.hidden).map((e) => withEdit(e, edits.get(e.id)));

  const part = params.get('pjesa');
  const area = bodyAreas.find((a) => a.id === part);
  if (area) {
    const ofArea = exercisesOfArea(shown, area);
    const muscles = area.muscles.filter((m) => ofArea.some((e) => e.main.includes(m)));
    const muscle = muscles.find((m) => m === params.get('muskuli')) ?? 'all';
    const choose = (next: Muscle | 'all') => setParams({ pjesa: area.id, ...(next !== 'all' && { muskuli: next }) }, { replace: true });
    const found = muscle === 'all' ? ofArea : ofArea.filter((e) => e.main.includes(muscle));
    return (
      <section>
        <Poster title={area.name} image={area.image} className="library__poster" size={[250, 440]} out={[24, 40]}>
          <p>{countText(ofArea.length)}</p>
          <Link className="button button--quiet button--small" to="/ushtrimet"><Icon name="back" />{t('Ushtrimet')}</Link>
        </Poster>
        <div className="week-part">
          <ReadyWorkoutCard key={area.id} area={area.id} exercises={shown} />
          {muscles.length > 1 && (
            <Choice label={t('Muskujt')} hideLabel options={[{ value: 'all', label: t('Të gjitha') }, ...muscles.map((value) => ({ value, label: muscleNames[value] }))]} value={muscle} onChange={choose} />
          )}
          <p className="library__count muted" role="status">{countText(found.length)}</p>
          <ExerciseCards exercises={found} />
        </div>
      </section>
    );
  }

  const listed = part === 'all' || query.trim() !== '';
  const found = searchExercises(shown, query);
  return (
    <section>
      <Poster title={part === 'all' ? t('Të gjitha ushtrimet') : t('Ushtrimet')} image={allMuscles} hero={part === 'all' ? undefined : shown.length} className="library__poster" size={[290, 520]} out={[70, 60]}>
        {part !== 'all' && <p>{t('ushtrime')}</p>}
        <div className="field library__search">
          <label className="visually-hidden" htmlFor={inputId}>{t('Kërko ushtrim ose muskul')}</label>
          <Icon name="search" />
          <input id={inputId} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('Kërko ushtrim ose muskul')} />
        </div>
        {part === 'all' && <Link className="button button--quiet button--small" to="/ushtrimet"><Icon name="back" />{t('Ushtrimet')}</Link>}
      </Poster>
      <div className="week-part">
        {part === 'all' && !query.trim() && <ReadyWorkoutCard key="all" area="all" exercises={shown} />}
        <p className="library__count muted" role="status">
          {listed && (found.length ? countText(found.length) : t('Nuk u gjet asgjë. Provo një muskul, p.sh. supet.'))}
        </p>
        {listed ? <ExerciseCards exercises={found} /> : (
          <>
            <h2>{t('Çfarë do të stërvitësh?')}</h2>
            <ul className="library__areas">
              {bodyAreas.map((a) => <AreaLink key={a.id} id={a.id} name={a.name} image={a.image} count={exercisesOfArea(shown, a).length} />)}
              <AreaLink id="all" name={t('Të gjitha')} image={allMuscles} count={shown.length} />
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

function AreaLink({ id, name, image, count }: { id: string; name: string; image: string; count: number }) {
  return (
    <li>
      <Link className="area" to={`/ushtrimet?pjesa=${id}`}>
        <img src={image} alt="" width="360" height="360" />
        <b>{name}</b>
        <small>{countText(count)}</small>
      </Link>
    </li>
  );
}

function ExerciseCards({ exercises }: { exercises: LibraryExercise[] }) {
  return (
    <ul className="library__list">
      {exercises.map((e) => (
        <li key={e.id}>
          <Link className="library__card" to={`/ushtrimet/${e.slug}`}>
            <span className="library__picture" aria-hidden="true">
              {figures[e.id]
                ? <img src={figures[e.id]!.still} alt="" width="440" height="550" loading="lazy" />
                : <><BodyMap sex="f" side="front" levels={levelsOf(e)} /><BodyMap sex="f" side="back" levels={levelsOf(e)} /></>}
            </span>
            <b><ExerciseNames {...e} /></b>
            <span className="library__muscles">{muscleList(e.main.length ? e.main : e.helping)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
