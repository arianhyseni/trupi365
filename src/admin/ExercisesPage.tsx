import { useId, useState } from 'react';
import { Link, useParams } from 'react-router';
import { loadExerciseEdits, useExerciseEdits, type ExerciseEdit, type ExerciseEdits } from '../account/exerciseEdits';
import { useSubmit } from '../account/useSubmit';
import { ConfirmBox } from '../components/ConfirmBox';
import { Checkbox, Field, FormError } from '../components/FormParts';
import { exerciseDetails } from '../data/exerciseDetails';
import { steps as englishTexts } from '../data/steps/en';
import { steps as albanianTexts } from '../data/steps/sq';
import { library, type LibraryExercise } from '../data/library';
import { lang } from '../i18n';
import { withEdit } from '../lib/exerciseEdit';
import { searchExercises } from '../lib/search';
import { muscleNames } from '../data/muscles';
import { AdminIcon } from './AdminIcon';
import { AdminPage } from './AdminPages';
import { approveExercises, loadWording, saveExerciseEdit, saveTexts } from './data';
import { exerciseCount } from './format';
import { PAGE } from './Pager';
import { BackToList, Chips, ExercisePicture, Nothing, Split, State, useWide } from './Parts';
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

export function ExercisesPage() {
  const { id } = useParams();
  const isWide = useWide();
  const edits = useExerciseEdits();
  // The panel always shows the newest texts, also after another admin changed them.
  const { data: ready, error } = useLoad(loadTexts);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [limit, setLimit] = useState(PAGE);
  const [message, setMessage] = useState('');
  const searched = searchExercises(library.map((e) => withEdit(e, edits.get(e.id))), query);
  const found = searched.filter((e) => matches[filter](edits.get(e.id)));
  const approved = library.filter((e) => edits.get(e.id)?.approved).length;
  const allChosen = found.length > 0 && chosen.size === found.length;
  const everything = found.length === library.length;
  const shown = id ?? (isWide ? found[0]?.id : undefined);

  const choose = (ids: Iterable<string>) => { setChosen(new Set(ids)); setMessage(''); };
  const toggle = (one: string) => choose(chosen.has(one) ? [...chosen].filter((other) => other !== one) : [...chosen, one]);
  // A new search starts a new choice, so nobody approves an exercise that is out of sight.
  const start = () => { choose([]); setLimit(PAGE); };

  const list = (
    <>
      <div className="adm-search"><Field label={t('Kërko ushtrim ose muskul')} placeholder={t('Kërko ushtrim ose muskul')} icon="search" type="search" value={query} onChange={(e) => { setQuery(e.target.value); start(); }} /></div>
      <Chips label={t('Filtro')} options={filters.map((f) => ({ ...f, count: searched.filter((e) => matches[f.value](edits.get(e.id))).length }))} value={filter} onChange={(value) => { setFilter(value); start(); }} />
      <p className="adm-message" role="status">{message || (found.length === 0 && exerciseCount(0))}</p>
      {found.length > 0 && (
        <div className="adm-panel adm-panel--list">
          <div className="adm-exercises__all">
            <Checkbox checked={allChosen} ref={(box) => { if (box) box.indeterminate = chosen.size > 0 && !allChosen; }} onChange={() => choose(allChosen ? [] : found.map((e) => e.id))}>
              {everything ? t('Zgjidh të {count} ushtrimet', { count: library.length }) : t('Zgjidh vetëm këto që u gjetën ({count})', { count: found.length })}
            </Checkbox>
          </div>
          <ul className="adm-rows adm-exercises">
            {found.slice(0, limit).map((e) => {
              const edit = edits.get(e.id);
              return (
                <li key={e.id}>
                  <label><input type="checkbox" aria-label={t('Zgjidh: {name}', { name: e.name })} checked={chosen.has(e.id)} onChange={() => toggle(e.id)} /></label>
                  <Link to={`/admin/ushtrimet/${e.id}`} aria-current={e.id === shown || undefined}>
                    <ExercisePicture exercise={e} />
                    <span><b>{e.name}</b>{lang === 'sq' && <small lang="en">{e.english}</small>}</span>
                    {edit?.hidden && <span className="adm-mark" title={t('I fshehur')}><AdminIcon name="eyeOff" /><span className="visually-hidden">{t('I fshehur')}</span></span>}
                    {edit?.approved ? <span className="adm-mark" data-good="true" title={t('I miratuar')}><AdminIcon name="tick" /><span className="visually-hidden">{t('I miratuar')}</span></span> : <small>{t('Pa u miratuar')}</small>}
                  </Link>
                </li>
              );
            })}
          </ul>
          {found.length > limit && <button type="button" className="button button--quiet adm-next" onClick={() => setLimit(limit + PAGE)}>{t('Shfaq edhe {n}', { n: Math.min(PAGE, found.length - limit) })}</button>}
        </div>
      )}
      {chosen.size > 0 && <ApproveBar ids={[...chosen]} edits={edits} onClear={() => choose([])} onDone={(text) => { choose([]); setMessage(text); }} />}
    </>
  );

  return (
    <AdminPage
      title={t('Ushtrimet')} error={error} loading={!ready}
      more={<span className="adm-part">{t('{approved} nga {count} të miratuara', { approved, count: library.length })}<i><i style={{ width: `${(approved / library.length) * 100}%` }} /></i></span>}
    >
      <Split kind="exercises" open={id !== undefined} list={list}>
        {shown ? <OneExercise key={shown} id={shown} /> : <Nothing icon="week">{t('Zgjidh një ushtrim.')}</Nothing>}
      </Split>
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
    <div className="adm-bar" role="region" aria-label={t('Ushtrimet e zgjedhura')}>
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

function OneExercise({ id }: { id: string }) {
  const exercise = library.find((e) => e.id === id);
  const edits = useExerciseEdits();
  // The form opens only with the newest texts, so an old copy never overwrites them.
  const { data: ready, error, reload } = useLoad(loadTexts);
  const back = <BackToList to="/admin/ushtrimet" />;
  if (!exercise) return <>{back}<p><Rich text="Ky ushtrim nuk ekziston. <a>Kthehu te ushtrimet</a>" tags={{ a: <Link to="/admin/ushtrimet" /> }} /></p></>;
  if (!ready) return <>{back}<p className="page-status" role="status">{error ?? t('Po hapet…')}</p></>;
  return <>{back}<EditForm exercise={exercise} edit={edits.get(id)} reload={reload} /></>;
}

function EditForm({ exercise, edit, reload }: { exercise: LibraryExercise; edit?: ExerciseEdit; reload: () => Promise<void> }) {
  const [name, setName] = useState(wordingOf(exercise.original));
  const [english, setEnglish] = useState(edit?.english ?? exercise.english);
  // The steps in exerciseDetails are known here only in the language of the page.
  const written = exerciseDetails[exercise.slug]?.steps.map((s) => `${s.title}. ${s.text}`).join('\n') ?? '';
  const writtenAlbanian = albanianTexts[exercise.id]?.join('\n') ?? (lang === 'sq' ? written : '');
  const writtenEnglish = englishTexts[exercise.id]?.join('\n') ?? (lang === 'en' ? written : '');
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

  const shown = withEdit(exercise, edit);
  return (
    <form className="adm-edit" onSubmit={submit} onChange={() => setSaved(false)}>
      <ExercisePicture exercise={exercise} />
      <div className="adm-edit__names">
        <header>
          <h2>{shown.name}</h2>
          <Link className="button button--quiet button--small" to={`/ushtrimet/${exercise.slug}`}><AdminIcon name="open" />{t('Shiko faqen')}</Link>
        </header>
        <p>{exercise.main.map((m) => <State key={m} tone="new">{muscleNames[m]}</State>)}</p>
        <Field label={t('Emri shqip')} hint={name.trim() === exercise.original ? undefined : t('Emri i parë: {albanian}', { albanian: exercise.original })} required maxLength={120} pattern=".*\S.*" value={name} onChange={(e) => setName(e.target.value)} />
        <Field label={t('Emri anglisht')} required maxLength={120} pattern=".*\S.*" value={english} onChange={(e) => setEnglish(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor={stepsId}>{t('Si bëhet, shqip')}</label>
        <textarea id={stepsId} rows={8} maxLength={4000} aria-describedby={`${stepsId}-hint`} value={steps} onChange={(e) => setSteps(e.target.value)} />
        <small id={`${stepsId}-hint`}>{t('Një hap në çdo rresht. Numrat shtohen vetë.')}</small>
      </div>
      <div className="field">
        <label htmlFor={`${stepsId}-en`}>{t('Si bëhet, anglisht')}</label>
        <textarea id={`${stepsId}-en`} rows={8} maxLength={4000} value={englishSteps} onChange={(e) => setEnglishSteps(e.target.value)} />
      </div>
      <div className="adm-switch"><Checkbox role="switch" checked={approved} onChange={(e) => setApproved(e.target.checked)}><b>{t('E miratoj')}</b><small>{t('E kam kontrolluar. Anëtarët nuk e shohin këtë.')}</small></Checkbox></div>
      <div className="adm-switch"><Checkbox role="switch" checked={hidden} onChange={(e) => setHidden(e.target.checked)}><b>{t('Fshihe nga biblioteka')}</b><small>{t('Programet që e përdorin nuk ndryshojnë.')}</small></Checkbox></div>
      <div className="adm-save">
        <p role="status">{saved && t('U ruajt. Anëtarët e shohin herën tjetër që e hapin faqen.')}</p>
        <FormError message={error} />
        <button className="button button--accent" disabled={busy}><AdminIcon name="tick" />{busy ? t('Po ruhet…') : t('Ruaje')}</button>
      </div>
    </form>
  );
}
