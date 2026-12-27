import { useId, useState } from 'react';
import { Link, useParams } from 'react-router';
import { loadExerciseEdits, useExerciseEdits, type ExerciseEdit, type ExerciseEdits } from '../account/exerciseEdits';
import { useSubmit } from '../account/useSubmit';
import { Choice } from '../components/Choice';
import { ConfirmBox } from '../components/ConfirmBox';
import { Checkbox, Field, FormError } from '../components/FormParts';
import { exerciseDetails } from '../data/exerciseDetails';
import { library, type LibraryExercise } from '../data/library';
import { lang } from '../i18n';
import { withEdit } from '../lib/exerciseEdit';
import { searchExercises } from '../lib/search';
import { AdminPage } from './AdminPages';
import { approveExercises, loadWording, saveExerciseEdit, saveTexts } from './data';
import { exerciseCount } from './format';
import { useLoad } from './useLoad';
import { t } from '../i18n';
import { wordingOf } from '../i18n/wording';
import { Rich } from '../components/Rich';

const filters = [
  { value: 'all', label: t('Të gjitha') },
  { value: 'open', label: t('Pa u miratuar') },
  { value: 'approved', label: t('Të miratuara') },
  { value: 'hidden', label: t('Të fshehura') },
] as const;

type Filter = (typeof filters)[number]['value'];

const matches: Record<Filter, (edit?: ExerciseEdit) => boolean> = {
  all: () => true,
  open: (edit) => !edit?.approved,
  approved: (edit) => edit?.approved === true,
  hidden: (edit) => edit?.hidden === true,
};

const loadTexts = async () => { await Promise.all([loadWording(), loadExerciseEdits()]); return true; };

export function ExerciseListPage() {
  const edits = useExerciseEdits();
  // The panel always shows the newest texts, also after another admin changed them.
  const { data: ready, error } = useLoad(loadTexts);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [message, setMessage] = useState('');
  const found = searchExercises(library.map((e) => withEdit(e, edits.get(e.id))), query).filter((e) => matches[filter](edits.get(e.id)));
  const approved = library.filter((e) => edits.get(e.id)?.approved).length;
  const allChosen = found.length > 0 && chosen.size === found.length;
  const everything = found.length === library.length;

  const choose = (ids: Iterable<string>) => { setChosen(new Set(ids)); setMessage(''); };
  const toggle = (id: string) => choose(chosen.has(id) ? [...chosen].filter((other) => other !== id) : [...chosen, id]);

  return (
    <AdminPage title={t('Ushtrimet')} error={error} loading={!ready}>
      <p className="lead">{t('{approved} nga {count} ushtrime janë miratuar.', { approved, count: library.length })}</p>
      {/* A new search starts a new choice, so nobody approves an exercise that is out of sight. */}
      <div className="admin__search"><Field label={t('Kërko ushtrim ose muskul')} type="search" value={query} onChange={(e) => { setQuery(e.target.value); choose([]); }} /></div>
      <div className="admin__filters"><Choice label={t('Filtro')} hideLabel options={filters} value={filter} onChange={(value) => { setFilter(value); choose([]); }} /></div>
      <p className="muted" role="status">{message || exerciseCount(found.length)}</p>
      {found.length > 0 && (
        <div className="admin__all">
          <Checkbox checked={allChosen} ref={(box) => { if (box) box.indeterminate = chosen.size > 0 && !allChosen; }} onChange={() => choose(allChosen ? [] : found.map((e) => e.id))}>
            {everything ? t('Zgjidh të {count} ushtrimet', { count: library.length }) : t('Zgjidh vetëm këto që u gjetën ({count})', { count: found.length })}
          </Checkbox>
        </div>
      )}
      <ul className="admin__list">
        {found.map((e) => {
          const edit = edits.get(e.id);
          return (
            <li key={e.id} className="admin__pick">
              <label><input type="checkbox" aria-label={t('Zgjidh: {name}', { name: e.name })} checked={chosen.has(e.id)} onChange={() => toggle(e.id)} /></label>
              <Link to={`/admin/ushtrimet/${e.id}`}>
                <span><b>{e.name}</b>{lang === 'sq' && <small lang="en">{e.english}</small>}</span>
                <span className="admin__end">
                  {edit?.hidden && <span className="tag tag--warn">{t('I fshehur')}</span>}
                  <span className={edit?.approved ? 'tag tag--good' : 'tag'}>{edit?.approved ? t('I miratuar') : t('Pa u miratuar')}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {chosen.size > 0 && <ApproveBar ids={[...chosen]} edits={edits} onClear={() => choose([])} onDone={(text) => { choose([]); setMessage(text); }} />}
    </AdminPage>
  );
}

/** Stays at the bottom of the screen while exercises are chosen. */
function ApproveBar({ ids, edits, onClear, onDone }: { ids: string[]; edits: ExerciseEdits; onClear: () => void; onDone: (message: string) => void }) {
  const [asking, setAsking] = useState<'approve' | 'unapprove' | null>(null);
  const approved = ids.filter((id) => edits.get(id)?.approved);
  const open = ids.filter((id) => !edits.get(id)?.approved);
  const { busy, error, submit } = useSubmit(async () => {
    const approve = asking === 'approve';
    const changed = await approveExercises(approve ? open : approved, approve);
    await loadExerciseEdits();
    onDone(approve ? t('U miratuan {changed}.', { changed: exerciseCount(changed) }) : t('U hoq miratimi për {changed}.', { changed: exerciseCount(changed) }));
  });

  return (
    <div className="admin__bar" role="region" aria-label={t('Ushtrimet e zgjedhura')}>
      {asking ? (
        <ConfirmBox label={asking === 'approve' ? t('Mirato') : t('Hiq miratimin')} no={t('Jo')} yes={busy ? t('Po ruhet…') : asking === 'approve' ? t('Po, miratoji') : t('Po, hiqe')} busy={busy} onNo={() => setAsking(null)} onYes={() => submit()}>
          {asking === 'approve'
            ? t('T’i miratosh {count}? Kjo do të thotë që i ke kontrolluar. Anëtarët nuk e shohin këtë shënim.', { count: exerciseCount(open.length) })
            : t('T’ua heqësh miratimin {count}? Mund t’i miratosh përsëri kur të duash.', { count: exerciseCount(approved.length) })}
        </ConfirmBox>
      ) : (
        <>
          <p role="status">{ids.length === 1 ? t('1 i zgjedhur') : t('{count} të zgjedhura', { count: ids.length })}</p>
          <button type="button" className="button button--quiet" onClick={onClear}>{t('Hiq zgjedhjen')}</button>
          {approved.length > 0 && <button type="button" className="button button--quiet" onClick={() => setAsking('unapprove')}>{t('Hiq miratimin ({count})', { count: approved.length })}</button>}
          {open.length > 0 && <button type="button" className="button button--accent" onClick={() => setAsking('approve')}>{t('Mirato ({count})', { count: open.length })}</button>}
        </>
      )}
      <FormError message={error} />
    </div>
  );
}

export function ExerciseEditPage() {
  const { id = '' } = useParams();
  const exercise = library.find((e) => e.id === id);
  const edits = useExerciseEdits();
  // The form opens only with the newest texts, so an old copy never overwrites them.
  const { data: ready, error, reload } = useLoad(loadTexts);
  if (!exercise) return <AdminPage title={t('Ushtrimi')}><p className="lead"><Rich text="Ky ushtrim nuk ekziston. <a>Kthehu te ushtrimet</a>" tags={{ a: <Link to="/admin/ushtrimet" /> }} /></p></AdminPage>;
  if (!ready) return <AdminPage title={t('Ushtrimi')} error={error} loading />;
  return <EditForm key={id} exercise={exercise} edit={edits.get(id)} reload={reload} />;
}

function EditForm({ exercise, edit, reload }: { exercise: LibraryExercise; edit?: ExerciseEdit; reload: () => Promise<void> }) {
  const [name, setName] = useState(wordingOf(exercise.original));
  const [english, setEnglish] = useState(edit?.english ?? exercise.english);
  // The steps in the code are known here only in the language of the page.
  const written = exerciseDetails[exercise.slug]?.steps.map((s) => `${s.title}. ${s.text}`).join('\n') ?? '';
  const writtenAlbanian = lang === 'sq' ? written : '';
  const writtenEnglish = lang === 'en' ? written : '';
  const [steps, setSteps] = useState(edit?.steps ?? writtenAlbanian);
  const [englishSteps, setEnglishSteps] = useState(edit?.english_steps ?? writtenEnglish);
  const [hidden, setHidden] = useState(edit?.hidden ?? false);
  const [approved, setApproved] = useState(edit?.approved ?? false);
  const [saved, setSaved] = useState(false);
  const stepsId = useId();

  const { busy, error, submit } = useSubmit(async () => {
    setSaved(false);
    // A text that is the same as in the code is not saved, so later changes in the code still show.
    const changed = (text: string, original: string) => (text.trim() === original.trim() ? '' : text);
    // The name is one of the texts of the site, so it changes on every page and in the list "Fjalët" too.
    await saveTexts([{ original: exercise.original, albanian: name }]);
    await saveExerciseEdit(exercise.id, {
      english: changed(english, exercise.english),
      steps: changed(steps, writtenAlbanian), englishSteps: changed(englishSteps, writtenEnglish), hidden, approved,
    });
    await reload();
    setSaved(true);
  });

  return (
    <AdminPage title={withEdit(exercise, edit).name}>
      <p><Link className="button button--quiet button--small" to={`/ushtrimet/${exercise.slug}`}>{t('Shiko faqen e ushtrimit')}</Link></p>
      <form className="form admin__form" onSubmit={submit} onChange={() => setSaved(false)}>
        <Field label={t('Emri shqip')} hint={name.trim() === exercise.original ? undefined : t('Emri i parë: {albanian}', { albanian: exercise.original })} required maxLength={120} pattern=".*\S.*" value={name} onChange={(e) => setName(e.target.value)} />
        <Field label={t('Emri anglisht')} required maxLength={120} pattern=".*\S.*" value={english} onChange={(e) => setEnglish(e.target.value)} />
        <div className="field">
          <label htmlFor={stepsId}>{t('Si bëhet, shqip')}</label>
          <textarea id={stepsId} rows={7} maxLength={4000} aria-describedby={`${stepsId}-hint`} value={steps} onChange={(e) => setSteps(e.target.value)} />
          <small id={`${stepsId}-hint`}>{t('Një hap në çdo rresht. Numrat shtohen vetë. Lëre bosh nëse nuk ka hapa të shkruar.')}</small>
        </div>
        <div className="field">
          <label htmlFor={`${stepsId}-en`}>{t('Si bëhet, anglisht')}</label>
          <textarea id={`${stepsId}-en`} rows={7} maxLength={4000} value={englishSteps} onChange={(e) => setEnglishSteps(e.target.value)} />
        </div>
        <Checkbox checked={approved} onChange={(e) => setApproved(e.target.checked)}>{t('E kam kontrolluar dhe e miratoj këtë ushtrim. Anëtarët nuk e shohin këtë shënim.')}</Checkbox>
        <Checkbox checked={hidden} onChange={(e) => setHidden(e.target.checked)}>{t('Fshihe nga biblioteka. Programet që e përdorin nuk ndryshojnë.')}</Checkbox>
        <FormError message={error} />
        <p role="status">{saved && t('U ruajt. Anëtarët e shohin herën tjetër që e hapin faqen.')}</p>
        <div className="form__buttons">
          <Link className="button button--quiet" to="/admin/ushtrimet">{t('Te lista')}</Link>
          <button className="button button--accent" disabled={busy}>{busy ? t('Po ruhet…') : t('Ruaje')}</button>
        </div>
      </form>
    </AdminPage>
  );
}
