import { useId, useState } from 'react';
import { Link } from 'react-router';
import { useExerciseEdits } from '../account/exerciseEdits';
import { groupNames, type ExerciseGroup } from '../data/exercises';
import { figures } from '../data/figures';
import { library } from '../data/library';
import { levelsOf } from '../data/muscles';
import { withEdit } from '../lib/exerciseEdit';
import { muscleList, searchExercises } from '../lib/search';
import { BodyMap } from './BodyMap';
import { Choice } from './Choice';
import { ExerciseNames } from './ExerciseName';
import { t } from '../i18n';

type Filter = ExerciseGroup | 'all';

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: t('Të gjitha') },
  ...(Object.keys(groupNames) as ExerciseGroup[]).map((value) => ({ value, label: groupNames[value] })),
];

export function ExerciseLibrary() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const inputId = useId();
  const edits = useExerciseEdits();
  const shown = library.filter((e) => !edits.get(e.id)?.hidden).map((e) => withEdit(e, edits.get(e.id)));
  const found = searchExercises(shown, query, filter);

  return (
    <section className="section gutter">
      <div className="container">
        <div className="library__top">
          <h1 className="title">{t('Biblioteka e ushtrimeve')}</h1>
          <div className="field library__search">
            <label htmlFor={inputId}>{t('Kërko ushtrim ose muskul')}</label>
            <input id={inputId} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('p.sh. vithet')} />
          </div>
        </div>
        <Choice label={t('Filtro')} hideLabel options={filters} value={filter} onChange={setFilter} />
        <p className="library__count muted" role="status">
          {found.length ? t('{count} ushtrime', { count: found.length }) : t('Nuk u gjet asgjë. Provo një muskul, p.sh. supet.')}
        </p>
        <ul className="library__list">
          {found.map((e) => (
            <li key={e.id}>
              <Link to={`/ushtrimet/${e.slug}`}>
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
      </div>
    </section>
  );
}
