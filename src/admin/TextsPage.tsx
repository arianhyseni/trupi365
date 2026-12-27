import { Fragment, useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useSubmit } from '../account/useSubmit';
import { Rich } from '../components/Rich';
import { Checkbox, Field, FormError } from '../components/FormParts';
import { library } from '../data/library';
import { t } from '../i18n';
import { parts } from '../i18n/en';
import type { Wording } from '../i18n/wording';
import { plain } from '../lib/text';
import { hasWord, keepsMarks, marksToKeep, replaceWord } from '../lib/wording';
import { AdminPage } from './AdminPages';
import { loadWording, saveTexts, type TextChange } from './data';
import { textCount } from './format';
import { useAddress } from './Pager';
import { useLoad } from './useLoad';

type Part = keyof typeof parts | 'exercises';

/** In the order of the list. What members see most comes first, the admin panel last. */
const partNames: Record<Part, string> = {
  exercises: t('Emrat e ushtrimeve'),
  everywhere: t('Butona dhe fjalë në gjithë faqen'),
  header: t('Menyja dhe fundi i faqes'),
  firstPage: t('Faqja e parë'),
  account: t('Regjistrimi dhe hyrja'),
  questions: t('Pyetjet dhe profili'),
  choices: t('Sportet, synimet dhe zgjedhjet'),
  health: t('Pyetjet e shëndetit'),
  myWeek: t('Java ime'),
  workoutNames: t('Emrat e stërvitjeve'),
  splits: t('Ndarja e stërvitjeve'),
  training: t('Gjatë stërvitjes'),
  afterWorkout: t('Pas stërvitjes'),
  ownProgram: t('Programi im'),
  sleep: t('Gjumi'),
  goalPage: t('Progresi'),
  startTest: t('Testi'),
  nutrition: t('Ushqimi'),
  calendar: t('Kalendari'),
  year: t('Viti'),
  messages: t('Mesazhet'),
  tour: t('Ballonat e ndihmës'),
  dates: t('Ditët dhe muajt'),
  travel: t('Stërvitja në udhëtim'),
  aerobics: t('Aerobi dhe zgjatje'),
  hiit: t('HIIT'),
  library: t('Biblioteka e ushtrimeve'),
  muscles: t('Muskujt'),
  equipment: t('Pajisjet'),
  figures: t('Fjalët te figura që lëviz'),
  gobletSquat: t('Udhëzimet e uljes me peshë në gjoks'),
  errors: t('Mesazhet e gabimeve'),
  legal: t('Privatësia dhe kushtet'),
  notFound: t('Faqja që nuk ekziston'),
  admin: t('Paneli i administrimit'),
  knowledge: t('Paneli: Njohuritë'),
  texts: t('Paneli: Fjalët'),
};

interface SiteText {
  /** The text in the code. */
  original: string;
  part: Part;
}

/** Every text once, in the first part that has it. */
const texts: SiteText[] = (() => {
  const all = new Map<string, SiteText>();
  for (const part of Object.keys(partNames) as Part[]) {
    const originals = part === 'exercises' ? library.map((e) => e.original) : Object.keys(parts[part]);
    for (const original of originals) if (!all.has(original)) all.set(original, { original, part });
  }
  return [...all.values()];
})();

const CHANGED = 'ndryshuara';
/** Long lists open a piece at a time. */
const PIECE = 40;

/** What was saved last, so that it can be taken back. */
interface Saved { count: number; before: TextChange[] }

export function TextsPage() {
  const { data: wording, error, reload } = useLoad(loadWording);
  const { params, change } = useAddress();
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState<Saved | null>(null);
  if (!wording) return <AdminPage title={t('Fjalët')} error={error} loading />;

  const save = async (changes: TextChange[]) => {
    const before = changes.map(({ original }) => ({ original, albanian: wording[original] ?? '' }));
    const count = await saveTexts(changes);
    await reload();
    setSaved({ count, before });
  };

  const wanted = query.trim();
  const chosen = params.get('pjesa');
  const part = (Object.keys(partNames) as Part[]).find((p) => p === chosen);
  const isChanged = ({ original }: SiteText) => original in wording;
  const shownPart = wanted ? null : chosen === CHANGED ? t('Të ndryshuarat') : part && partNames[part];
  const found = wanted
    ? texts.filter(({ original }) => plain(original).includes(plain(wanted)) || plain(wording[original] ?? '').includes(plain(wanted)))
    : chosen === CHANGED ? texts.filter(isChanged) : texts.filter((text) => text.part === part);

  return (
    <AdminPage title={shownPart || t('Fjalët')} error={error}>
      {shownPart
        ? <p className="lead"><Link to="/admin/fjalet">{t('Te të gjitha pjesët')}</Link></p>
        : <p className="lead">{t('Ndrysho çdo fjalë shqipe që shohin anëtarët. Kërko një fjalë, ose hap një pjesë të faqes.')}</p>}
      <div className="admin__search"><Field label={t('Kërko një fjalë ose fjali')} type="search" value={query} onChange={(e) => { setQuery(e.target.value); setSaved(null); }} /></div>
      <SavedMessage saved={saved} onUndo={save} />
      {wanted || shownPart
        ? <Found key={wanted || chosen} texts={found} wording={wording} word={wanted} onSave={save} />
        : (
          <ul className="admin__list texts__parts">
            {texts.some(isChanged) && <PartLink id={CHANGED} name={t('Të ndryshuarat')} count={texts.filter(isChanged).length} onOpen={change} />}
            {(Object.keys(partNames) as Part[]).map((p) => <PartLink key={p} id={p} name={partNames[p]} count={texts.filter((text) => text.part === p).length} onOpen={change} />)}
          </ul>
        )}
    </AdminPage>
  );
}

function PartLink({ id, name, count, onOpen }: { id: string; name: string; count: number; onOpen: (name: string, value: string) => void }) {
  return <li><Link to={`/admin/fjalet?pjesa=${id}`} onClick={(e) => { e.preventDefault(); onOpen('pjesa', id); }}><b>{name}</b><span className="muted">{textCount(count)}</span></Link></li>;
}

function SavedMessage({ saved, onUndo }: { saved: Saved | null; onUndo: (before: TextChange[]) => Promise<void> }) {
  const { busy, error, submit } = useSubmit(async () => { if (saved) await onUndo(saved.before); });
  return (
    <>
      <div className="knowledge__message texts__saved" role="status">
        {saved && (
          <>
            <span>{saved.count ? t('U ruajt: {texts}. Anëtarët e shohin herën tjetër që e hapin faqen.', { texts: textCount(saved.count) }) : t('Asgjë nuk ndryshoi.')}</span>
            {saved.count > 0 && <button type="button" className="button button--quiet" disabled={busy} onClick={() => submit()}>{t('Ktheje mbrapsht')}</button>}
          </>
        )}
      </div>
      <FormError message={error} />
    </>
  );
}

interface FoundProps {
  texts: SiteText[];
  wording: Wording;
  /** What was searched. Empty in a part of the site. */
  word: string;
  onSave: (changes: TextChange[]) => Promise<void>;
}

function Found({ texts: found, wording, word, onSave }: FoundProps) {
  const [limit, setLimit] = useState(PIECE);
  const [open, setOpen] = useState<string | null>(null);
  const [replacing, setReplacing] = useState(false);
  const now = ({ original }: SiteText) => wording[original] ?? original;
  const withWord = word ? found.filter((text) => hasWord(now(text), word)) : [];

  if (replacing) return <ReplaceForm word={word} texts={withWord.map((text) => ({ ...text, now: now(text) }))} onClose={() => setReplacing(false)} onSave={onSave} />;
  return (
    <>
      {withWord.length > 1 && (
        <button type="button" className="button button--accent texts__replace" onClick={() => setReplacing(true)}>
          {t('Ndrysho “{word}” kudo ({count})', { word, count: withWord.length })}
        </button>
      )}
      <p className="muted texts__count" role="status">
        {found.length ? textCount(found.length) : t('Nuk u gjet asgjë. Provo vetëm një pjesë të fjalës.')}
        {word && found.length > 1 && withWord.length === 0 && `. ${t('Për ta ndryshuar një fjalë kudo, shkruaje të plotë, me ë dhe ç.')}`}
      </p>
      <ul className="texts">
        {found.slice(0, limit).map((text) => (
          <li key={text.original}>
            {open === text.original
              ? <TextForm original={text.original} now={now(text)} onClose={() => setOpen(null)} onSave={onSave} />
              : (
                <button type="button" className="texts__text" onClick={() => setOpen(text.original)}>
                  <span>
                    <span>{marked(now(text), word)}</span>
                    {word && <small>{partNames[text.part]}</small>}
                    {text.original in wording && <small>{t('Ishte: {text}', { text: text.original })}</small>}
                  </span>
                  <span className="texts__change">{t('Ndrysho')}</span>
                </button>
              )}
          </li>
        ))}
      </ul>
      {found.length > limit && <button type="button" className="button button--quiet texts__more" onClick={() => setLimit(limit + PIECE)}>{t('Shfaq edhe {texts}', { texts: textCount(Math.min(PIECE, found.length - limit)) })}</button>}
    </>
  );
}

/** Shows where a word stands in a text. */
function marked(text: string, word: string): ReactNode {
  const at = word ? text.toLowerCase().indexOf(word.toLowerCase()) : -1;
  return at < 0 ? text : <>{text.slice(0, at)}<mark>{text.slice(at, at + word.length)}</mark>{text.slice(at + word.length)}</>;
}

function TextForm({ original, now, onClose, onSave }: { original: string; now: string; onClose: () => void; onSave: FoundProps['onSave'] }) {
  const [text, setText] = useState(now);
  const [broken, setBroken] = useState(false);
  const id = useId();
  const keep = marksToKeep(original);
  const { busy, error, submit } = useSubmit(async () => {
    const right = keepsMarks(original, text);
    setBroken(!right);
    if (!right) return;
    await onSave([{ original, albanian: text }]);
    onClose();
  });
  return (
    <form className="texts__form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={id}>{t('Teksti i ri')}</label>
        <textarea id={id} autoFocus required maxLength={2000} rows={Math.min(8, Math.ceil(now.length / 34) + 1)} aria-describedby={`${id}-hint`} value={text} onChange={(e) => setText(e.target.value)} />
        <small id={`${id}-hint`}>
          {now !== original && <span>{t('Teksti i parë: {original}', { original })}</span>}
          {keep.length > 0 && <span><Rich text="Mos i ndrysho këto pjesë, faqja i mbush vetë: {parts}" values={{ parts: keep.map((mark, i) => <Fragment key={mark}>{i > 0 && ' '}<code>{mark}</code></Fragment>) }} /></span>}
        </small>
      </div>
      <FormError message={broken ? t('Një nga pjesët që duhet të mbeten mungon ose ka ndryshuar. Shkruaje siç ishte.') : error} />
      <div className="form__buttons">
        <button type="button" className="button button--quiet" onClick={onClose}>{t('Anulo')}</button>
        {now !== original && <button type="button" className="button button--quiet" onClick={() => setText(original)}>{t('Vendos tekstin e parë')}</button>}
        <button className="button button--accent" disabled={busy || !text.trim()}>{busy ? t('Po ruhet…') : t('Ruaje')}</button>
      </div>
    </form>
  );
}

/** Changes one word in many texts. Each new text is shown first, and can be left out. */
function ReplaceForm({ word, texts: found, onClose, onSave }: { word: string; texts: (SiteText & { now: string })[]; onClose: () => void; onSave: FoundProps['onSave'] }) {
  const [next, setNext] = useState('');
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const ready = next.trim() !== '' && !/[<>{}]/.test(next);
  const changes = found.filter((text) => !left.has(text.original)).map(({ original, now }) => ({ original, albanian: replaceWord(now, word, next.trim()) }));
  const { busy, error, submit } = useSubmit(async () => { await onSave(changes); onClose(); });
  const toggle = (original: string) => setLeft(new Set(left.has(original) ? [...left].filter((other) => other !== original) : [...left, original]));
  return (
    <form className="texts__replacing" onSubmit={submit}>
      <Field label={t('Në vend të “{word}” shkruaj', { word })} required maxLength={120} autoFocus autoComplete="off" value={next} onChange={(e) => setNext(e.target.value)} />
      <p className="muted">{t('Kështu do të duken tekstet. Hiqe shenjën te ato që duhet të mbeten si janë. Trajtat e tjera të fjalës kërkoji veç.')}</p>
      <ul className="texts">
        {found.map(({ original, now, part }) => (
          <li key={original}>
            <Checkbox checked={!left.has(original)} onChange={() => toggle(original)}>
              {ready && !left.has(original) ? marked(replaceWord(now, word, next.trim()), next.trim()) : marked(now, word)}
              <small>{partNames[part]}</small>
            </Checkbox>
          </li>
        ))}
      </ul>
      <div className="admin__bar">
        <button type="button" className="button button--quiet" onClick={onClose}>{t('Anulo')}</button>
        <button className="button button--accent" disabled={busy || !ready || changes.length === 0}>{busy ? t('Po ruhet…') : t('Ndrysho në {texts}', { texts: textCount(changes.length) })}</button>
        <FormError message={error} />
      </div>
    </form>
  );
}
