import { useId, useState } from 'react';
import { Link } from 'react-router';
import { groupNames, type ExerciseGroup } from '../data/exercises';
import { figures } from '../data/figures';
import { library } from '../data/library';
import { levelsOf } from '../data/muscles';
import { muscleList, searchExercises } from '../lib/search';
import { BodyMap } from './BodyMap';
import { Choice } from './Choice';
import { ExerciseName } from './ExerciseName';

type Filter = ExerciseGroup | 'all';

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Të gjitha' },
  ...(Object.keys(groupNames) as ExerciseGroup[]).map((value) => ({ value, label: groupNames[value] })),
];

export function ExerciseLibrary() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const inputId = useId();
  const found = searchExercises(library, query, filter);

  return (
    <section className="section gutter">
      <div className="container">
        <div className="library__top">
          <h1 className="title">Biblioteka e ushtrimeve</h1>
          <div className="field library__search">
            <label htmlFor={inputId}>Kërko ushtrim ose muskul</label>
            <input id={inputId} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="p.sh. vithet" />
          </div>
        </div>
        <Choice label="Filtro" hideLabel options={filters} value={filter} onChange={setFilter} />
        <p className="library__count muted" role="status">
          {found.length ? `${found.length} ushtrime` : 'Nuk u gjet asgjë. Provo një muskul, p.sh. supet.'}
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
                <b><ExerciseName name={e.name} /></b>
                <span className="library__muscles">{muscleList(e.main.length ? e.main : e.helping)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
