import { useId, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import allMuscles from '../assets/muscles/all.webp';
import { useExerciseEdits } from '../account/exerciseEdits';
import { ALL_EXERCISES, areaPages, bodyAreas, homeArea, type BodyArea } from '../data/bodyAreas';
import { figures } from '../data/figures';
import { library, type LibraryExercise } from '../data/library';
import { levelsOf, muscleNames, type Muscle } from '../data/muscles';
import { withEdit } from '../lib/exerciseEdit';
import { exercisesOfArea, muscleList, searchExercises } from '../lib/search';
import { BodyMap } from './BodyMap';
import { Choice } from './Choice';
import { ExerciseNames } from './ExerciseName';
import { Icon } from './Icon';
import { PageHead } from './PageHead';
import { Poster } from './Poster';
import { ReadyWorkoutCard } from './ReadyWorkoutCard';
import { t } from '../i18n';

const countText = (count: number) => (count === 1 ? t('1 ushtrim') : t('{count} ushtrime', { count }));

function useShownExercises() {
  const edits = useExerciseEdits();
  return library.filter((e) => !edits.get(e.id)?.hidden).map((e) => withEdit(e, edits.get(e.id)));
}

/** The exercises of one part of the body, or those for home. The chosen muscle is in the address, so the back button works. */
export function ExerciseArea({ area }: { area: BodyArea }) {
  const [params, setParams] = useSearchParams();
  const shown = useShownExercises();
  const ofArea = exercisesOfArea(shown, area);
  const muscles = area.muscles.filter((m) => ofArea.some((e) => e.main.includes(m)));
  const muscle = muscles.find((m) => m === params.get('muskuli')) ?? 'all';
  const choose = (next: Muscle | 'all') => setParams(next === 'all' ? {} : { muskuli: next }, { replace: true });
  const found = muscle === 'all' ? ofArea : ofArea.filter((e) => e.main.includes(muscle));
  return (
    <section>
      <PageHead title={t('{title}, me figura që lëvizin', { title: area.title })} description={t('{title}: {count} ushtrime në shqip, me figura që lëvizin. Shiko si bëhet secili dhe cilët muskuj punojnë.', { title: area.title, count: ofArea.length })} path={`/ushtrimet/${area.slug}`} trail={[{ name: t('Ushtrimet'), path: '/ushtrimet' }, { name: area.title, path: `/ushtrimet/${area.slug}` }]} />
      <Poster title={area.title} image={area.image} className={area.id === homeArea.id ? 'library__poster library__poster--photo' : 'library__poster'} size={[250, 440]} out={[24, 40]}>
        <p>{countText(ofArea.length)}</p>
        <Link className="button button--quiet button--small" to="/ushtrimet"><Icon name="back" />{t('Ushtrimet')}</Link>
      </Poster>
      <div className="week-part">
        <ReadyWorkoutCard key={area.id} area={area.id === homeArea.id ? 'all' : area.id} exercises={shown} />
        {muscles.length > 1 && (
          <Choice label={t('Muskujt')} hideLabel options={[{ value: 'all', label: t('Të gjitha') }, ...muscles.map((value) => ({ value, label: muscleNames[value] }))]} value={muscle} onChange={choose} />
        )}
        <p className="library__count muted" role="status">{countText(found.length)}</p>
        <ExerciseCards exercises={found} />
      </div>
    </section>
  );
}

/** The parts of the body and the search, or every exercise. */
export function ExerciseLibrary({ all = false }: { all?: boolean }) {
  const [params] = useSearchParams();
  const [query, setQuery] = useState('');
  const inputId = useId();
  const shown = useShownExercises();

  // The parts had their place in the ?query before.
  const part = params.get('pjesa');
  if (part) return <Navigate to={part === 'all' ? ALL_EXERCISES : `/ushtrimet/${bodyAreas.find((a) => a.id === part)?.slug ?? ''}`} replace />;

  const listed = all || query.trim() !== '';
  const found = searchExercises(shown, query);
  return (
    <section>
      {all
        ? <PageHead title={t('Të gjitha ushtrimet: {count} lëvizje në shqip', { count: shown.length })} description={t('Lista e plotë me {count} ushtrime në shqip, për shtëpi dhe palestër, me figura që lëvizin.', { count: shown.length })} path={ALL_EXERCISES} trail={[{ name: t('Ushtrimet'), path: '/ushtrimet' }, { name: t('Të gjitha ushtrimet'), path: ALL_EXERCISES }]} />
        : <PageHead title={t('Ushtrime në shqip, me figura që lëvizin')} description={t('{count} ushtrime për shtëpi dhe palestër. Zgjidh pjesën e trupit dhe shiko lëvizjen, muskujt që punojnë dhe si bëhet çdo ushtrim.', { count: shown.length })} path="/ushtrimet" />}
      <Poster title={all ? t('Të gjitha ushtrimet') : t('Ushtrimet')} image={allMuscles} hero={all ? undefined : shown.length} className="library__poster" size={[290, 520]} out={[70, 60]}>
        {!all && <p>{t('ushtrime')}</p>}
        <div className="field library__search">
          <label className="visually-hidden" htmlFor={inputId}>{t('Kërko ushtrim ose muskul')}</label>
          <Icon name="search" />
          <input id={inputId} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('Kërko ushtrim ose muskul')} />
        </div>
        {all && <Link className="button button--quiet button--small" to="/ushtrimet"><Icon name="back" />{t('Ushtrimet')}</Link>}
      </Poster>
      <div className="week-part">
        {all && !query.trim() && <ReadyWorkoutCard key="all" area="all" exercises={shown} />}
        <p className="library__count muted" role="status">
          {listed && (found.length ? countText(found.length) : t('Nuk u gjet asgjë. Provo një muskul, p.sh. supet.'))}
        </p>
        {listed ? <ExerciseCards exercises={found} /> : (
          <>
            <h2>{t('Çfarë do të stërvitësh?')}</h2>
            <ul className="library__areas">
              {areaPages.map((a) => <AreaLink key={a.id} to={`/ushtrimet/${a.slug}`} name={a.name} image={a.image} count={exercisesOfArea(shown, a).length} />)}
              <AreaLink to={ALL_EXERCISES} name={t('Të gjitha')} image={allMuscles} count={shown.length} />
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

function AreaLink({ to, name, image, count }: { to: string; name: string; image: string; count: number }) {
  return (
    <li>
      <Link className={image === homeArea.image ? 'area area--photo' : 'area'} to={to}>
        <img src={image} alt="" width="360" height="360" />
        <b>{name}</b>
        <small>{countText(count)}</small>
      </Link>
    </li>
  );
}

export function ExerciseCards({ exercises }: { exercises: LibraryExercise[] }) {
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
