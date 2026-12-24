import { useId, useState } from 'react';
import { Link } from 'react-router';
import { exerciseDetails } from '../data/exerciseDetails';
import { exerciseList, groupNames, type ExerciseGroup } from '../data/exercises';
import { muscleList, searchExercises } from '../lib/search';
import { Choice } from './Choice';
import { ExerciseName } from './ExerciseName';

type Filter = ExerciseGroup | 'all';

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Të gjitha' },
  ...(Object.keys(groupNames) as ExerciseGroup[]).map((value) => ({ value, label: groupNames[value] })),
];

/** How many exercises to show before the visitor searches or filters. */
const PREVIEW = 10;

export function ExerciseLibrary() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const inputId = useId();

  const found = searchExercises(exerciseList, query, filter);
  const shown = filter === 'all' && !query.trim() ? found.slice(0, PREVIEW) : found;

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
        <ul className="library__list">
          {shown.map((e) => (
            <li key={e.slug}>
              {exerciseDetails[e.slug] ? <Link to={`/ushtrimet/${e.slug}`}><ExerciseName name={e.name} /></Link> : <b><ExerciseName name={e.name} /></b>}
              <span className="library__dose">{e.dose}</span>
              <span className="library__muscles">{muscleList(e.main.length ? e.main : e.helping)}</span>
              <span className="library__equipment">{e.equipment}</span>
            </li>
          ))}
        </ul>
        <p className="muted" role="status">
          {found.length ? `${shown.length} nga ${found.length} ushtrime.` : 'Nuk u gjet asgjë. Provo një muskul, p.sh. supet.'}
        </p>
      </div>
    </section>
  );
}
