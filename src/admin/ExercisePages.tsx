import { useId, useState } from 'react';
import { Link, useParams } from 'react-router';
import { loadExerciseEdits, useExerciseEdits, type ExerciseEdit } from '../account/exerciseEdits';
import { useSubmit } from '../account/useSubmit';
import { Choice } from '../components/Choice';
import { Checkbox, Field, FormError } from '../components/FormParts';
import { exerciseDetails } from '../data/exerciseDetails';
import { library, type LibraryExercise } from '../data/library';
import { withEdit } from '../lib/exerciseEdit';
import { searchExercises } from '../lib/search';
import { AdminPage } from './AdminPages';
import { saveExerciseEdit } from './data';
import { useLoad } from './useLoad';

const filters = [
  { value: 'all', label: 'Të gjitha' },
  { value: 'open', label: 'Pa u miratuar' },
  { value: 'hidden', label: 'Të fshehura' },
] as const;

type Filter = (typeof filters)[number]['value'];

export function ExerciseListPage() {
  const edits = useExerciseEdits();
  // The panel always shows the newest texts, also after another admin changed them.
  const { error } = useLoad(loadExerciseEdits);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const matches = (edit: ExerciseEdit | undefined) => filter === 'all' || (filter === 'open' ? !edit?.approved : edit?.hidden === true);
  const found = searchExercises(library.map((e) => withEdit(e, edits.get(e.id))), query, 'all').filter((e) => matches(edits.get(e.id)));
  const approved = library.filter((e) => edits.get(e.id)?.approved).length;

  return (
    <AdminPage title="Ushtrimet" error={error}>
      <p className="lead">{approved} nga {library.length} ushtrime janë miratuar.</p>
      <div className="admin__search"><Field label="Kërko ushtrim ose muskul" type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
      <div className="admin__filters"><Choice label="Filtro" hideLabel options={filters} value={filter} onChange={setFilter} /></div>
      <p className="muted" role="status">{found.length} ushtrime</p>
      <ul className="admin__list">
        {found.map((e) => {
          const edit = edits.get(e.id);
          return (
            <li key={e.id}>
              <Link to={`/admin/ushtrimet/${e.id}`}>
                <span><b>{e.name}</b><small lang="en">{e.english}</small></span>
                <span className="admin__end">
                  {edit?.hidden && <span className="tag tag--warn">I fshehur</span>}
                  <span className={edit?.approved ? 'tag tag--good' : 'tag'}>{edit?.approved ? 'I miratuar' : 'Pa u miratuar'}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </AdminPage>
  );
}

export function ExerciseEditPage() {
  const { id = '' } = useParams();
  const exercise = library.find((e) => e.id === id);
  const edits = useExerciseEdits();
  // The form opens only with the newest texts, so an old copy never overwrites them.
  const { data: ready, error, reload } = useLoad(async () => { await loadExerciseEdits(); return true; });
  if (!exercise) return <AdminPage title="Ushtrimi"><p className="lead">Ky ushtrim nuk ekziston. <Link to="/admin/ushtrimet">Kthehu te ushtrimet</Link></p></AdminPage>;
  if (!ready) return <AdminPage title="Ushtrimi" error={error} loading />;
  return <EditForm key={id} exercise={exercise} edit={edits.get(id)} reload={reload} />;
}

function EditForm({ exercise, edit, reload }: { exercise: LibraryExercise; edit?: ExerciseEdit; reload: () => Promise<void> }) {
  const [name, setName] = useState(edit?.name ?? exercise.name);
  const [english, setEnglish] = useState(edit?.english ?? exercise.english);
  const written = exerciseDetails[exercise.slug]?.steps.map((s) => `${s.title}. ${s.text}`).join('\n') ?? '';
  const [steps, setSteps] = useState(edit?.steps ?? written);
  const [hidden, setHidden] = useState(edit?.hidden ?? false);
  const [approved, setApproved] = useState(edit?.approved ?? false);
  const [saved, setSaved] = useState(false);
  const stepsId = useId();

  const { busy, error, submit } = useSubmit(async () => {
    setSaved(false);
    // A text that is the same as in the code is not saved, so later changes in the code still show.
    const changed = (text: string, original: string) => (text.trim() === original.trim() ? '' : text);
    await saveExerciseEdit(exercise.id, {
      name: changed(name, exercise.name), english: changed(english, exercise.english), steps: changed(steps, written), hidden, approved,
    });
    await reload();
    setSaved(true);
  });

  return (
    <AdminPage title={withEdit(exercise, edit).name}>
      <p className="lead"><Link to={`/ushtrimet/${exercise.slug}`}>Shiko faqen e ushtrimit</Link></p>
      <form className="form admin__form" onSubmit={submit} onChange={() => setSaved(false)}>
        <Field label="Emri shqip" hint={name.trim() === exercise.name ? undefined : `Emri i parë: ${exercise.name}`} required maxLength={120} pattern=".*\S.*" value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Emri anglisht" required maxLength={120} pattern=".*\S.*" value={english} onChange={(e) => setEnglish(e.target.value)} />
        <div className="field">
          <label htmlFor={stepsId}>Si bëhet</label>
          <textarea id={stepsId} rows={7} maxLength={4000} aria-describedby={`${stepsId}-hint`} value={steps} onChange={(e) => setSteps(e.target.value)} />
          <small id={`${stepsId}-hint`}>Një hap në çdo rresht. Numrat shtohen vetë. Lëre bosh nëse nuk ka hapa të shkruar.</small>
        </div>
        <Checkbox checked={approved} onChange={(e) => setApproved(e.target.checked)}>E kam kontrolluar dhe e miratoj këtë ushtrim. Anëtarët nuk e shohin këtë shënim.</Checkbox>
        <Checkbox checked={hidden} onChange={(e) => setHidden(e.target.checked)}>Fshihe nga biblioteka. Programet që e përdorin nuk ndryshojnë.</Checkbox>
        <FormError message={error} />
        <p role="status">{saved && 'U ruajt. Anëtarët e shohin herën tjetër që e hapin faqen.'}</p>
        <div className="form__buttons">
          <Link className="button button--quiet" to="/admin/ushtrimet">Te lista</Link>
          <button className="button button--accent" disabled={busy}>{busy ? 'Po ruhet…' : 'Ruaje'}</button>
        </div>
      </form>
    </AdminPage>
  );
}
