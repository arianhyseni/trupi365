import { Fragment, useDeferredValue, useId, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useSubmit } from '../account/useSubmit';
import { Rich } from '../components/Rich';
import { Checkbox, Field, FormError } from '../components/FormParts';
import { library } from '../data/library';
import { t } from '../i18n';
import { parts } from '../i18n/en';
import type { Wording } from '../i18n/wording';
import { plain } from '../lib/text';
import { formsOf, keepsMarks, marksToKeep, replaceWords } from '../lib/wording';
import { AdminIcon } from './AdminIcon';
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
  yourProgram: t('Programi yt'),
  workoutNames: t('Emrat e stërvitjeve'),
  splits: t('Ndarja e stërvitjeve'),
  training: t('Gjatë stërvitjes'),
  watch: t('Ora jote'),
  afterWorkout: t('Pas stërvitjes'),
  ownProgram: t('Programi im'),
  programs: t('Programet e mia'),
  sleep: t('Gjumi'),
  goalPage: t('Progresi'),
  records: t('Rekordet dhe raportet'),
  startTest: t('Testi'),
  nutrition: t('Ushqimi'),
  calendar: t('Kalendari'),
  year: t('Viti'),
  messages: t('Mesazhet'),
  tour: t('Ballonat e ndihmës'),
  restDay: t('Ditët e pushimit'),
  dates: t('Ditët dhe muajt'),
  travel: t('Stërvitja në udhëtim'),
  firstDay: t('Dita e parë në palestër'),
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
/** The form that changes a word everywhere. */
const EVERYWHERE = 'kudo';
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

  const chosen = params.get('pjesa');
  const toParts = <Link className="button button--quiet button--small" to="/admin/fjalet"><AdminIcon name="back" />{t('Te të gjitha pjesët')}</Link>;
  const part = (Object.keys(partNames) as Part[]).find((p) => p === chosen);
  if (chosen === EVERYWHERE) {
    const close = () => change('pjesa', '');
    return (
      <AdminPage title={t('Ndrysho një fjalë kudo')} more={toParts} error={error}>
        <ReplaceForm first={query} wording={wording} onSave={async (changes) => { await save(changes); setQuery(''); close(); }} onClose={close} />
      </AdminPage>
    );
  }

  const wanted = query.trim();
  const isChanged = ({ original }: SiteText) => original in wording;
  const shownPart = wanted ? null : chosen === CHANGED ? t('Të ndryshuarat') : part && partNames[part];
  const found = wanted
    ? texts.filter(({ original }) => plain(original).includes(plain(wanted)) || plain(wording[original] ?? '').includes(plain(wanted)))
    : chosen === CHANGED ? texts.filter(isChanged) : texts.filter((text) => text.part === part);

  return (
    <AdminPage title={shownPart || t('Fjalët')} more={shownPart ? toParts : textCount(texts.length)} error={error}>
      <div className="adm-search">
        <Field label={t('Kërko një fjalë ose fjali')} placeholder={t('Kërko një fjalë ose fjali')} icon="search" type="search" value={query} onChange={(e) => { setQuery(e.target.value); setSaved(null); }} />
        {!shownPart && <button type="button" className="button button--accent" onClick={() => { setSaved(null); change('pjesa', EVERYWHERE); }}><AdminIcon name="edit" />{wanted ? t('Ndrysho “{word}” kudo', { word: wanted }) : t('Ndrysho një fjalë kudo')}</button>}
      </div>
      <SavedMessage saved={saved} onUndo={save} />
      {wanted || shownPart
        ? <Found key={wanted || chosen} texts={found} wording={wording} word={wanted} onSave={save} />
        : (
          <ul className="texts__parts">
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
  const now = ({ original }: SiteText) => wording[original] ?? original;
  return (
    <>
      <p className="muted texts__count" role="status">
        {found.length ? textCount(found.length) : t('Nuk u gjet asgjë. Provo vetëm një pjesë të fjalës.')}
      </p>
      <ul className="texts">
        {found.slice(0, limit).map((text) => (
          <li key={text.original}>
            {open === text.original
              ? <TextForm original={text.original} now={now(text)} onClose={() => setOpen(null)} onSave={onSave} />
              : (
                <button type="button" className="texts__text" onClick={() => setOpen(text.original)}>
                  <span>
                    <span>{marked(now(text), [word])}</span>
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

/** Shows where the words stand in a text, also inside longer words. */
function marked(text: string, words: string[]): ReactNode {
  const any = words.filter(Boolean).sort((a, b) => b.length - a.length).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  if (!any) return text;
  return text.split(new RegExp(`(${any})`, 'giu')).map((piece, i) => (i % 2 ? <mark key={i}>{piece}</mark> : piece));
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

interface ReplaceProps {
  /** What was already searched. */
  first: string;
  wording: Wording;
  onSave: FoundProps['onSave'];
  onClose: () => void;
}

/** Changes a word in every text, each of its forms on its own. The new texts are shown first, and can be left out or corrected. */
function ReplaceForm({ first, wording, onSave, onClose }: ReplaceProps) {
  const [word, setWord] = useState(first);
  const [next, setNext] = useState<Record<string, string>>({});
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const [corrected, setCorrected] = useState<Record<string, string>>({});
  const [limit, setLimit] = useState(PIECE);
  const searched = useDeferredValue(word.trim());
  const forms = useMemo(() => formsOf(texts.map(({ original }) => wording[original] ?? original), searched), [wording, searched]);

  const filled = forms.filter(({ form }) => next[form]?.trim());
  const wrong = filled.some(({ form }) => /[<>{}]/.test(next[form]));
  const words = new Map(filled.map(({ form }) => [form, next[form]]));
  const found = wrong ? [] : texts.flatMap((text) => {
    const now = wording[text.original] ?? text.original;
    const changed = replaceWords(now, words);
    return changed === now ? [] : [{ ...text, now, next: corrected[text.original] ?? changed }];
  });
  const changes = found.filter((text) => !left.has(text.original)).map(({ original, next: albanian }) => ({ original, albanian }));
  const broken = changes.some(({ original, albanian }) => !albanian.trim() || !keepsMarks(original, albanian));
  const { busy, error, submit } = useSubmit(() => onSave(changes));
  const start = (value: string) => { setWord(value); setNext({}); setLeft(new Set()); setCorrected({}); setLimit(PIECE); };
  const toggle = (original: string) => setLeft(new Set(left.has(original) ? [...left].filter((other) => other !== original) : [...left, original]));

  return (
    <form className="texts__replacing" onSubmit={submit}>
      <Field label={t('Cilën fjalë do të ndryshosh?')} type="search" autoFocus={!first} autoComplete="off" maxLength={120} value={word} onChange={(e) => start(e.target.value)} />
      {searched && forms.length === 0 && <p className="muted" role="status">{t('Kjo fjalë nuk është në faqe.')}</p>}
      {forms.length > 0 && (
        <>
          <p className="muted">{t('Këto janë trajtat e fjalës në faqe. Shkruaj të renë vetëm te ato që do t\'i ndryshosh. Të tjerat mbeten si janë.')}</p>
          <ul className="texts__forms">
            {forms.map(({ form, count }) => (
              <li key={form}>
                <Field label={`${form} (${count})`} placeholder={t('Mbetet si është')} autoComplete="off" autoCapitalize="none" maxLength={120} value={next[form] ?? ''} onChange={(e) => { setNext({ ...next, [form]: e.target.value }); setCorrected({}); }} />
              </li>
            ))}
          </ul>
        </>
      )}
      {found.length > 0 && (
        <>
          <p className="muted">{t('Kështu do të duken tekstet. Hiqe shenjën te ato që duhet të mbeten si janë, ose rregulloje fjalinë.')}</p>
          <ul className="texts">
            {found.slice(0, limit).map(({ original, now, next: text, part }) => (
              <li key={original}>
                <Preview
                  original={original} text={text} now={now} part={partNames[part]} words={[...words.values()].map((w) => w.trim())} used={!left.has(original)}
                  onToggle={() => toggle(original)} onCorrect={(value) => setCorrected({ ...corrected, [original]: value })}
                />
              </li>
            ))}
          </ul>
          {found.length > limit && <button type="button" className="button button--quiet texts__more" onClick={() => setLimit(limit + PIECE)}>{t('Shfaq edhe {texts}', { texts: textCount(Math.min(PIECE, found.length - limit)) })}</button>}
        </>
      )}
      <div className="adm-bar">
        <button type="button" className="button button--quiet" onClick={onClose}>{t('Anulo')}</button>
        <button className="button button--accent" disabled={busy || broken || changes.length === 0}>{busy ? t('Po ruhet…') : changes.length ? t('Ndrysho në {texts}', { texts: textCount(changes.length) }) : t('Ndrysho')}</button>
        <FormError message={wrong ? t('Hiqi kllapat nga fjala e re.') : broken ? t('Një nga pjesët që duhet të mbeten mungon ose ka ndryshuar. Shkruaje siç ishte.') : error} />
      </div>
    </form>
  );
}

interface PreviewProps {
  original: string;
  text: string;
  now: string;
  part: string;
  words: string[];
  used: boolean;
  onToggle: () => void;
  onCorrect: (text: string) => void;
}

function Preview({ original, text, now, part, words, used, onToggle, onCorrect }: PreviewProps) {
  const [open, setOpen] = useState(false);
  const wrong = !text.trim() || !keepsMarks(original, text);
  return (
    <div className="texts__preview">
      <Checkbox checked={used} onChange={onToggle}>
        {used ? marked(text, words) : now}
        <small>{part}</small>
      </Checkbox>
      {used && !open && <button type="button" className="texts__change" onClick={() => setOpen(true)}>{t('Rregulloje')}</button>}
      {used && open && <div className="field"><textarea aria-label={t('Teksti i ri')} aria-invalid={wrong} autoFocus maxLength={2000} rows={Math.min(8, Math.ceil(text.length / 34) + 1)} value={text} onChange={(e) => onCorrect(e.target.value)} /></div>}
    </div>
  );
}
