import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { soreAreas } from '../account/options';
import { reloadProgramChanges } from '../account/programChanges';
import { errorMessage } from '../account/messages';
import { useSubmit } from '../account/useSubmit';
import { ConfirmBox } from '../components/ConfirmBox';
import { Field, FormError } from '../components/FormParts';
import { Sheet } from '../components/Sheet';
import { library } from '../data/library';
import { fitsRule, programRules, ruleText, type Rule } from '../data/programRules';
import { todayIso } from '../lib/date';
import { problemOf } from '../lib/programChanges';
import { AdminPage } from './AdminPages';
import { canBuild, followBuilds, isStuck, startBuild, stepOf, type BuildProblem, type BuildStep } from './building';
import { MAX_FILE_MB, addFile, addLink, addNote, decideProposal, deleteSource, fileAddress, loadKnowledge, type Proposal, type ProposalStatus, type ReadingProblem, type Source } from './data';
import { AdminIcon } from './AdminIcon';
import { download } from './download';
import { formatDay, formatMoment } from './format';
import { Nothing, State, type Tone } from './Parts';
import { checkReadings, startReading, type Pages } from './reading';
import { Cancelled } from './upload';
import { useLoad } from './useLoad';
import { t } from '../i18n';

const icons = {
  file: 'M6 3h8l5 5v13H6ZM14 3v5h5M12.5 17.5v-6M9.8 14l2.7-2.7 2.7 2.7',
  link: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2',
  note: 'M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19ZM14.5 6.5l3 3',
};
const sourceKinds: Record<Source['kind'], string> = { file: t('Skedar'), link: t('Lidhje'), note: t('Shënim') };
const nameOf = (id: string) => library.find((e) => e.id === id)?.name ?? id;
const ruleOf = (p: Proposal): Rule | undefined => (p.kind === 'rule' && !problemOf(p.change) ? programRules[p.change.rule] : undefined);
const isBroken = (p: Proposal) => p.change !== null && problemOf(p.change) !== null;
const numberOf = (p: Proposal) => t('Nr. {id}', { id: p.id });

const problems: Record<ReadingProblem, string> = {
  limit: t('Kufiri i muajit nuk lejon më lexime. Provo muajin tjetër, ose kërkoje te projekti.'),
  credit: t('Kreditet e Claude mbaruan. Provo kur të vijnë të rejat, ose kërkoje te projekti.'),
  key: t('Çelësi i Claude nuk punon. Kontrolloje, ose kërkoje te projekti.'),
  too_big: t('Është shumë i gjatë. Ndaje në disa skedarë.'),
  unreadable: t('Claude nuk e hap dot. Ruaje si PDF pa fjalëkalim, ose kërkoje te projekti.'),
  partial: t('Një pjesë nuk u lexua. Për pjesën tjetër, kërkoje te projekti.'),
  failed: t('Leximi nuk shkoi. Provoje përsëri.'),
};
const isReading = ({ reading }: Source) => reading?.finished === false;
const CHECK_EVERY = 60_000;

/** GitHub answers 60 times an hour. */
const FOLLOW_EVERY = 120_000;

const buildProblems: Record<BuildProblem, string> = {
  limit: t('Claude ka arritur kufirin për tani. Provoje pas një ore.'),
  key: t('Butoni nuk e nis dot Claude. Shkruaji te projekti, p.sh. "Ndërto nr. 7".'),
  unsure: t('Nuk erdhi përgjigje. Shiko te projekti nëse Claude ka nisur.'),
  failed: t('Nuk u nis. Provoje përsëri.'),
};
/** What happens with an accepted idea, in the order of the list: what needs the super admin comes first. */
const buildSteps: { step: BuildStep; title: string; tone: Tone; state: string }[] = [
  { step: 'ready', title: t('Gati, presin po-në tënde'), tone: 'new', state: t('Gati') },
  { step: 'building', title: t('Po ndërtohen'), tone: 'wait', state: t('Po ndërtohet') },
  { step: 'waiting', title: t('Presin të ndërtohen'), tone: 'off', state: t('Pret') },
  { step: 'live', title: t('Janë në faqe'), tone: 'good', state: t('Në faqe') },
];

export function KnowledgePage({ isSuper }: { isSuper: boolean }) {
  // The cards show the numbers that count now, so the approved changes come first.
  const { data, error, reload } = useLoad(async () => {
    const [knowledge] = await Promise.all([loadKnowledge(), reloadProgramChanges()]);
    return knowledge;
  });
  // Whether Claude reads by itself. Only the super admin starts it, because it costs money.
  const [automatic, setAutomatic] = useState(false);
  const reading = data?.sources.some(isReading) ?? false;
  useEffect(() => {
    if (!isSuper) return;
    let gone = false;
    const check = async () => {
      const ready = await checkReadings();
      if (gone) return;
      if (ready !== null) setAutomatic(ready);
      if (ready && reading) await reload();
    };
    void check();
    const timer = reading ? setInterval(check, CHECK_EVERY) : undefined;
    return () => { gone = true; clearInterval(timer); };
  }, [isSuper, reading, reload]);

  // Whether the button can start Claude, and how far the ideas are.
  const [canStart, setCanStart] = useState(false);
  useEffect(() => {
    if (isSuper) void canBuild().then(setCanStart);
  }, [isSuper]);
  const latest = useRef<Proposal[]>([]);
  latest.current = data?.proposals ?? [];
  const building = latest.current.some((p) => ['building', 'ready'].includes(stepOf(p)));
  useEffect(() => {
    if (!isSuper || !building) return;
    let gone = false;
    // Without an answer from GitHub, the page shows what it knew.
    const follow = async () => {
      const changed = await followBuilds(latest.current).catch(() => false);
      if (changed && !gone) await reload();
    };
    void follow();
    const timer = setInterval(follow, FOLLOW_EVERY);
    return () => { gone = true; clearInterval(timer); };
  }, [isSuper, building, reload]);

  const [message, setMessage] = useState('');
  // Says it when a source was read while the page was open.
  const wasReading = useRef<string[]>([]);
  useEffect(() => {
    if (!data) return;
    const ready = data.sources.filter((s) => wasReading.current.includes(s.id) && s.read_at);
    wasReading.current = data.sources.filter(isReading).map((s) => s.id);
    if (ready.length) setMessage(ready.map(({ title, proposals }) => t('Claude e lexoi "{title}": {n} {n:propozim|propozime}.', { title, n: proposals })).join(' '));
  }, [data]);
  // It floats over the page, so it goes away by itself.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 8000);
    return () => clearTimeout(timer);
  }, [message]);
  const done = async (text: string) => { await reload(); setMessage(text); };

  const [saving, setSaving] = useState(false);
  // A long book is cut into parts here first, which takes a moment.
  const [sending, setSending] = useState<string[]>([]);
  const [pages, setPages] = useState<Record<string, Pages>>({});
  useKeepOpen(sending.length > 0);
  const [failed, setFailed] = useState<Record<string, string>>({});
  const read = async (sources: Source[]) => {
    setSending((ids) => [...ids, ...sources.map((s) => s.id)]);
    for (const source of sources) {
      const problem = await startReading(source, (now) => setPages((all) => ({ ...all, [source.id]: now }))).then((found) => (found ? problems[found] : ''), errorMessage);
      setFailed((all) => ({ ...all, [source.id]: problem }));
      await reload();
      setSending((ids) => ids.filter((id) => id !== source.id));
    }
  };
  const added = async () => {
    if (!automatic) return done(t('U ruajt. Tani shkruaji Claude te projekti: "Lexo burimet e reja".'));
    const before = new Set(data?.sources.map((s) => s.id));
    const { sources } = await loadKnowledge();
    await done(t('U ruajt. Tani po përgatitet për lexim.'));
    void read(sources.filter((s) => !before.has(s.id) && !s.read_at));
  };

  // The number of a proposal never changes, so the order doesn't either.
  const all = [...(data?.proposals ?? [])].sort((a, b) => a.id - b.id);
  const open = all.filter((p) => p.status === 'open');
  const waiting = [
    { title: t('Ndryshojnë programet'), about: t('Vlejnë sapo t’i miratosh.'), list: open.filter((p) => p.kind !== 'option') },
    { title: t('Ide të reja për faqen'), about: t('Pasi t’i pranosh, duhen ndërtuar.'), list: open.filter((p) => p.kind === 'option') },
    { title: t('Me shënimin tënd'), about: t('Shkruaji Claude te projekti: "Rregullo propozimet me shënim".'), list: all.filter((p) => p.status === 'commented') },
  ].filter(({ list }) => list.length > 0);
  const ideas = all.filter((p) => p.kind === 'option' && p.status === 'approved');
  const decided = [
    { title: (count: number) => t('Vlejnë tani: {count}', { count }), list: all.filter((p) => p.status === 'approved' && p.kind !== 'option') },
    { title: (count: number) => t('Nuk u pranuan: {count}', { count }), list: all.filter((p) => p.status === 'declined') },
  ].filter(({ list }) => list.length > 0);

  return (
    <AdminPage title={t('Njohuritë')} more={data && (
      <>
        {automatic && <span>{t('Leximi këtë muaj: ${spent} nga ${limit}.', { spent: data.spent.toFixed(2), limit: data.limit })}</span>}
        <button type="button" className="button button--quiet button--small" onClick={() => setSaving(true)}><AdminIcon name="down" />{t('Shkarko njohuritë')}</button>
      </>
    )} error={error} loading={!data}>
      <p className="knowledge__message" role="status">{message}</p>
      <div className="adm-split adm-split--knowledge">
        <div>
          <section className="adm-panel">
            <h2>{isSuper ? t('Presin vendimin tënd: {count}', { count: open.length }) : t('Presin vendimin e super adminit: {count}', { count: open.length })}</h2>
            {waiting.length === 0 && (ideas.length > 0 ? <p className="muted">{t('Asnjë propozim i ri. Shto një burim.')}</p> : <Nothing icon="idea">{t('Asnjë propozim i ri. Shto një burim.')}</Nothing>)}
            {isSuper && <AcceptAdvice proposals={open} onDone={done} />}
            {waiting.map(({ title, about, list }) => (
              <div key={title} className="knowledge__group">
                <h3>{title}</h3>
                <p className="muted">{about}</p>
                {list.map((p) => <ProposalCard key={p.id} proposal={p} isSuper={isSuper} onDone={done} />)}
              </div>
            ))}
          </section>
          {ideas.length > 0 && (
            <section className="adm-panel">
              <h2>{t('Idetë e pranuara')}</h2>
              <p className="muted">{canStart ? t('Shtyp "Ndërtoje" dhe Claude nis punën. Asgjë nuk del në faqe pa po-në tënde.') : t('Për të nisur një, shkruaji Claude te projekti, p.sh. "Ndërto nr. 7".')}</p>
              {buildSteps.map(({ step, title, tone, state }) => {
                const list = ideas.filter((p) => stepOf(p) === step);
                return list.length > 0 && (
                  <div key={step} className="knowledge__group">
                    <h3>{title}: {list.length}</h3>
                    <ul className="day-list">{list.map((p) => <Idea key={p.id} proposal={p} step={step} state={<State tone={tone}>{state}</State>} canStart={canStart} isSuper={isSuper} onDone={done} />)}</ul>
                  </div>
                );
              })}
            </section>
          )}
          {decided.length > 0 && (
            <section className="adm-panel">
              <h2>{t('Të vendosura')}</h2>
              {decided.map(({ title, list }) => (
                <details key={list[0].id} className="knowledge__decided">
                  <summary>{title(list.length)}</summary>
                  <ul className="day-list">{list.map((p) => <Decided key={p.id} proposal={p} isSuper={isSuper} onDone={done} />)}</ul>
                </details>
              ))}
            </section>
          )}
        </div>
        <section className="adm-panel">
          <h2>{t('Shto çfarë di')}</h2>
          <p className="muted">{automatic ? t('Claude e lexon vetë dhe propozon. Vendos super admini.') : t('Claude e lexon kur t’i thuash te projekti. Vendos super admini.')}</p>
          <AddSource onDone={added} />
          <h2>{t('Burimet')}</h2>
          {data?.sources.length === 0 && <p className="muted">{t('Ende asnjë burim.')}</p>}
          <ul className="day-list">{data?.sources.map((s) => (
            <SourceRow key={s.id} source={s} sending={sending.includes(s.id)} pages={pages[s.id]} problem={failed[s.id] || (s.reading?.error ? problems[s.reading.error] : null)} onRead={automatic ? () => read([s]) : undefined} onDeleted={() => done('')} />
          ))}</ul>
        </section>
      </div>
      {saving && <SaveKnowledge onClose={() => setSaving(false)} />}
    </AdminPage>
  );
}

const fileKinds = {
  page: { icon: 'book', name: t('Për ta lexuar'), about: t('Hapet në çdo shfletues dhe mund të printohet') },
  json: { icon: 'open', name: t('Për një faqe tjetër'), about: t('Të njëjtat njohuri si të dhëna (JSON)') },
} as const;

/** One file with the rules in the code and the approved proposals together. */
function SaveKnowledge({ onClose }: { onClose: () => void }) {
  const kind = useRef<keyof typeof fileKinds>('page');
  const [saved, setSaved] = useState('');
  const { busy, error, submit } = useSubmit(async () => {
    setSaved('');
    // The newest decisions count, also when another admin made them. The rules in words are only loaded here.
    const [{ knowledgeJson, knowledgePage }, { proposals, sources }] = await Promise.all([import('./knowledgeFile'), loadKnowledge(), reloadProgramChanges()]);
    const today = todayIso();
    const asPage = kind.current === 'page';
    const name = `trupi365-${t('njohurite')}-${today}.${asPage ? 'html' : 'json'}`;
    download(name, (asPage ? knowledgePage : knowledgeJson)({ proposals, sources, today }), asPage ? 'text/html' : 'application/json');
    setSaved(t('U shkarkua: {name}. E gjen te shkarkimet e pajisjes.', { name }));
  });
  return (
    <Sheet title={t('Shkarko njohuritë')} onClose={onClose}>
      <p>{t('Të gjitha rregullat e stërvitjes dhe propozimet e miratuara, me arsyet dhe burimet.')}</p>
      <div className="knowledge__add knowledge__save">
        {(Object.keys(fileKinds) as (keyof typeof fileKinds)[]).map((id) => (
          <button key={id} type="button" disabled={busy} onClick={() => { kind.current = id; submit(); }}>
            <AdminIcon name={fileKinds[id].icon} />
            <span><b>{fileKinds[id].name}</b><small>{fileKinds[id].about}</small></span>
          </button>
        ))}
      </div>
      <p role="status">{busy ? t('Po shkarkohet…') : saved}</p>
      <FormError message={error} />
    </Sheet>
  );
}

interface Upload {
  id: string;
  file: File;
  step: 'waiting' | 'sending' | 'failed';
  /** Bytes. */
  sent: number;
  stop: AbortController;
}
const newUpload = (file: File): Upload => ({ id: crypto.randomUUID(), file, step: 'waiting', sent: 0, stop: new AbortController() });

/** Asks before the tab is closed while something is still being sent from this computer. */
function useKeepOpen(busy: boolean) {
  useEffect(() => {
    if (!busy) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [busy]);
}

const megabytes = (bytes: number) => (bytes / 1024 / 1024).toFixed(1);

/** A bar with what is happening above it. Without a value, nobody knows how much is left, and the bar only shows that it goes on. */
function Progress({ label, value, note }: { label: string; value?: number; note: string }) {
  const percent = value === undefined ? undefined : Math.floor(value * 100);
  return (
    <div className="knowledge__progress">
      <p><b>{label}</b>{percent !== undefined && <span>{percent}%</span>}</p>
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><i style={percent === undefined ? undefined : { width: `${percent}%` }} /></div>
      <small>{note}</small>
    </div>
  );
}

function UploadRow({ upload: { file, step, sent }, canRetry, onCancel, onRetry }: { upload: Upload; canRetry: boolean; onCancel: () => void; onRetry: () => void }) {
  const all = megabytes(file.size);
  const sentAll = sent >= file.size;
  return (
    <li>
      <b>{file.name}</b>
      {step === 'waiting' && <small>{t('Pret radhën. {all} MB.', { all })}</small>}
      {step === 'sending' && (sentAll
        ? <Progress label={t('Po ruhet…')} note={t('Skedari mbërriti. Edhe një çast.')} />
        : <Progress label={t('Po ngarkohet…')} value={sent / file.size} note={t('{sent} nga {all} MB. Mos e mbyll faqen.', { sent: megabytes(sent), all })} />)}
      {step === 'failed' && <FormError message={t('Nuk u ngarkua. Kontrollo internetin dhe provo përsëri.')} />}
      <span className="knowledge__row-buttons">
        {step === 'failed' && <button type="button" className="button button--accent" disabled={!canRetry} aria-label={t('Provo përsëri: {name}', { name: file.name })} onClick={onRetry}>{t('Provo përsëri')}</button>}
        {!(step === 'sending' && sentAll) && <button type="button" className="button button--quiet" aria-label={t('Anulo: {name}', { name: file.name })} onClick={onCancel}>{t('Anulo')}</button>}
      </span>
    </li>
  );
}

function AddSource({ onDone }: { onDone: () => Promise<void> }) {
  const input = useRef<HTMLInputElement>(null);
  const [writing, setWriting] = useState<'link' | 'note' | null>(null);
  const [tooBig, setTooBig] = useState<string | null>(null);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const busy = uploads.some((u) => u.step === 'waiting' || u.step === 'sending');
  useKeepOpen(busy);

  const change = (id: string, values: Partial<Upload>) => setUploads((all) => all.map((u) => (u.id === id ? { ...u, ...values } : u)));
  const remove = (id: string) => setUploads((all) => all.filter((u) => u.id !== id));
  /** One after the other. A file that fails doesn't stop the rest. */
  const send = async (list: Upload[]) => {
    let saved = 0;
    for (const { id, file, stop } of list) {
      if (stop.signal.aborted) continue;
      change(id, { step: 'sending' });
      try {
        await addFile(file, (sent) => change(id, { sent }), stop.signal);
        saved += 1;
        remove(id);
      } catch (e) {
        if (e instanceof Cancelled) remove(id);
        else change(id, { step: 'failed' });
      }
    }
    if (saved > 0) await onDone();
  };
  const cancel = ({ id, stop }: Upload) => { stop.abort(); remove(id); };
  const retry = ({ id, file }: Upload) => {
    const again = newUpload(file);
    setUploads((all) => all.map((u) => (u.id === id ? again : u)));
    void send([again]);
  };

  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = [...(event.target.files ?? [])];
    // The same file can be chosen again after a mistake.
    event.target.value = '';
    const big = picked.find((f) => f.size > MAX_FILE_MB * 1024 * 1024);
    setTooBig(big ? t('Skedari "{name}" është më i madh se {mb} MB. Ndaje në pjesë, ose vendose te Google Drive dhe shto lidhjen.', { name: big.name, mb: MAX_FILE_MB }) : null);
    if (big || !picked.length) return;
    const list = picked.map(newUpload);
    setUploads((all) => [...all, ...list]);
    void send(list);
  };

  const buttons = [
    { kind: 'file', about: t('Libër PDF, dokument ose foto'), press: () => input.current?.click() },
    { kind: 'link', about: t('Artikull, faqe ose Google Drive'), press: () => setWriting('link') },
    { kind: 'note', about: t('Shkruaj çfarë di nga përvoja'), press: () => setWriting('note') },
  ] as const;

  return (
    <>
      <div className="knowledge__add">
        {buttons.map(({ kind, about, press }) => (
          <button key={kind} type="button" disabled={busy} onClick={press}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[kind]} /></svg>
            <span><b>{sourceKinds[kind]}</b><small>{about}</small></span>
          </button>
        ))}
      </div>
      <input ref={input} type="file" hidden multiple accept=".pdf,.doc,.docx,.txt,.md,.epub,.ppt,.pptx,.xls,.xlsx,image/*" onChange={choose} />
      <FormError message={tooBig} />
      {uploads.length > 0 && <ul className="knowledge__uploads">{uploads.map((u) => <UploadRow key={u.id} upload={u} canRetry={!busy} onCancel={() => cancel(u)} onRetry={() => retry(u)} />)}</ul>}
      {writing && <WriteSource kind={writing} onClose={() => setWriting(null)} onDone={async () => { setWriting(null); await onDone(); }} />}
    </>
  );
}

const MAX_NOTE = 20_000;

function WriteSource({ kind, onClose, onDone }: { kind: 'link' | 'note'; onClose: () => void; onDone: () => Promise<void> }) {
  const id = useId();
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [body, setBody] = useState('');
  const { busy, error, submit } = useSubmit(async () => {
    await (kind === 'link' ? addLink(title, url.trim()) : addNote(title, body));
    await onDone();
  });
  return (
    <Sheet title={sourceKinds[kind]} keepOpen onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label={t('Titulli')} required maxLength={200} pattern=".*\S.*" value={title} onChange={(e) => setTitle(e.target.value)} />
        {kind === 'link' ? (
          <Field label={t('Adresa')} hint={t('Adresa fillon me https://')} type="url" required maxLength={2000} pattern="\s*https?://.+" value={url} onChange={(e) => setUrl(e.target.value)} />
        ) : (
          <div className="field">
            <label htmlFor={id}>{t('Shënimi')}</label>
            <textarea id={id} rows={6} required maxLength={MAX_NOTE} aria-describedby={`${id}-hint`} value={body} onChange={(e) => setBody(e.target.value)} />
            <small id={`${id}-hint`}>{t('{count} nga {max} shenja', { count: body.length, max: MAX_NOTE })}</small>
          </div>
        )}
        <FormError message={error} />
        <button className="button button--accent" disabled={busy || (kind === 'note' && !body.trim())}>{busy ? t('Po ruhet…') : t('Ruaje')}</button>
      </form>
    </Sheet>
  );
}

interface ProposalProps { proposal: Proposal; isSuper: boolean; onDone: (message: string) => Promise<void> }

function ProposalCard({ proposal: p, isSuper, onDone }: ProposalProps) {
  const [changing, setChanging] = useState(false);
  const decision = useRef<ProposalStatus>('approved');
  const { busy, error, submit } = useSubmit(async () => {
    await decideProposal(p.id, decision.current);
    await onDone(decision.current === 'declined' ? t('Nuk u pranua. E gjen te "Nuk u pranuan".') : yesText(p));
  });
  const decide = (next: ProposalStatus) => { decision.current = next; submit(); };
  const broken = isBroken(p);
  const rule = ruleOf(p);

  return (
    <details className="knowledge__card">
      <summary>
        <span className="knowledge__number">{numberOf(p)}</span>
        <span className="knowledge__title">
          <b>{p.title}</b>
          <Change proposal={p} />
        </span>
        {broken ? <span className="tag tag--warn">{t('Ka gabim')}</span> : p.advice && <span className={p.advice === 'yes' ? 'tag tag--good' : 'tag'}>{adviceText[p.advice]}</span>}
      </summary>
      {p.advice && <p className="knowledge__comment"><b>{adviceText[p.advice]}.</b> {p.advice_why}</p>}
      {rule && <p className="muted">{rule.label}</p>}
      <p>{p.reason}</p>
      <dl>
        <div><dt>{t('Për kë:')}</dt> <dd>{p.audience}</dd></div>
        {p.kind === 'exercise' && !broken && (
          <>
            <div><dt>{t('Në vend të:')}</dt> <dd>{p.change.beside.map(nameOf).join(', ')}</dd></div>
            {!!p.change.avoid?.length && <div><dt>{t('Jo me dhimbje te:')}</dt> <dd>{soreAreas.filter((a) => p.change.avoid!.includes(a.value)).map((a) => a.label.toLowerCase()).join(', ')}</dd></div>}
          </>
        )}
        <div><dt>{t('Burimi:')}</dt> <dd>{p.origin}</dd></div>
      </dl>
      {p.kind === 'exercise' && !broken && <p className="muted">{t('Disa anëtarë e marrin këtë ushtrim. Programi i të tjerëve nuk ndryshon.')}</p>}
      {broken && <p className="form-error">{t('Ky propozim ka një gabim dhe nuk mund të përdoret. Shtyp "Shkruaj një shënim", që Claude ta rregullojë.')}</p>}
      {p.status === 'commented' && p.comment && <p className="knowledge__comment">{t('Shënimi yt: {comment}', { comment: p.comment })}</p>}
      <FormError message={error} />
      {isSuper && (
        <div className="knowledge__buttons">
          {!broken && (
            <div>
              <button type="button" className="button button--accent" disabled={busy} onClick={() => decide('approved')}>{p.kind === 'option' ? t('Pranoje') : t('Miratoje')}</button>
              <small>{p.kind === 'option' ? t('Hyn te lista për t’u ndërtuar.') : t('Programet ndryshojnë menjëherë.')}</small>
            </div>
          )}
          <div>
            <button type="button" className="button button--quiet" disabled={busy} onClick={() => setChanging(true)}>{rule ? t('Ndrysho numrin') : t('Shkruaj një shënim')}</button>
            <small>{rule ? t('Vendos numrin tënd dhe miratoje.') : t('Thuaj çfarë duhet ndryshuar.')}</small>
          </div>
          <div>
            <button type="button" className="button button--quiet" disabled={busy} onClick={() => decide('declined')}>{t('Jo')}</button>
            <small>{t('Nuk ndryshon asgjë.')}</small>
          </div>
        </div>
      )}
      {changing && (
        <Sheet title={p.title} keepOpen onClose={() => setChanging(false)}>
          {p.kind === 'rule' && rule
            ? <ChangeNumber id={p.id} rule={rule} value={p.change.value} onDone={() => onDone(yesText(p))} />
            : <Comment id={p.id} saved={p.comment ?? ''} onDone={() => onDone(t('Shënimi u ruajt.'))} onClose={() => setChanging(false)} />}
        </Sheet>
      )}
    </details>
  );
}

const adviceText = { yes: t('Claude thotë po'), no: t('Claude thotë jo') };

/** "2 min → 150 s", for a proposal that changes a number. */
function Change({ proposal: p }: { proposal: Proposal }) {
  const rule = ruleOf(p);
  if (p.kind !== 'rule' || !rule) return null;
  return <span className="knowledge__change"><s>{ruleText(rule, rule.read())}</s> <b>→ {ruleText(rule, p.change.value)}</b></span>;
}

/** Decides everything the way Claude advises, after showing what that means. */
function AcceptAdvice({ proposals, onDone }: { proposals: Proposal[]; onDone: (message: string) => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const advised = proposals.filter((p) => p.advice && !isBroken(p));
  const { busy, error, submit } = useSubmit(async () => {
    let saved = 0;
    try {
      for (const p of advised) {
        await decideProposal(p.id, p.advice === 'yes' ? 'approved' : 'declined');
        saved += 1;
      }
    } finally {
      // After a mistake in the middle, the page still shows what was saved.
      if (saved > 0) await onDone(t('U ruajtën {n} {n:vendim|vendime}.', { n: saved }));
    }
    setAsking(false);
  });
  if (advised.length < 2) return null;
  const parts = [
    { title: t('Ndryshojnë programet menjëherë'), list: advised.filter((p) => p.advice === 'yes' && p.kind !== 'option') },
    { title: t('Hyjnë te lista për t’u ndërtuar'), list: advised.filter((p) => p.advice === 'yes' && p.kind === 'option') },
    { title: t('Nuk pranohen'), list: advised.filter((p) => p.advice === 'no') },
  ].filter(({ list }) => list.length > 0);
  if (!asking) return <button type="button" className="button button--quiet knowledge__all" onClick={() => setAsking(true)}>{t('Prano të gjitha këshillat ({count})', { count: advised.length })}</button>;
  return (
    <div className="knowledge__summary">
      {parts.map(({ title, list }) => (
        <div key={title}>
          <h3>{title}</h3>
          <ul>{list.map((p) => <li key={p.id}><span className="knowledge__number">{numberOf(p)}</span> <span>{p.title} <Change proposal={p} /></span></li>)}</ul>
        </div>
      ))}
      <p className="muted">{t('Çdo vendim mund ta kthesh prapa te "Të vendosura".')}</p>
      <FormError message={error} />
      <div>
        <button type="button" className="button button--accent" disabled={busy} onClick={() => submit()}>{busy ? t('Po ruhet…') : t('Po, prano të gjitha')}</button>
        <button type="button" className="button button--quiet" disabled={busy} onClick={() => setAsking(false)}>{t('Jo tani')}</button>
      </div>
    </div>
  );
}

const yesText = (p: Proposal) => (p.kind === 'option' ? t('U pranua. E gjen te "Idetë e pranuara".') : t('U miratua. Vlen për programet nga hapja tjetër e faqes.'));

function ChangeNumber({ id, rule, value, onDone }: { id: number; rule: Rule; value: number | readonly number[]; onDone: () => Promise<void> }) {
  const one = typeof value === 'number';
  const [typed, setTyped] = useState((one ? [value] : [...value]).map(String));
  const { min, max, unit } = rule;
  const numbers = typed.map((text) => (/^\d+$/.test(text.trim()) ? Number(text) : NaN));
  const next = one ? numbers[0] : numbers;
  const { busy, error, submit } = useSubmit(async () => {
    await decideProposal(id, 'approved', { value: next });
    await onDone();
  });
  const limits = t('Nga {min} deri {max}.', { min, max });
  const hint = unit === 's' ? t('Në sekonda. {limits}', { limits }) : unit === 'min' ? t('Në minuta. {limits}', { limits }) : limits;
  const labels = one ? [t('Numri i ri')] : [t('Nga'), t('Deri')];
  return (
    <form className="form" onSubmit={submit}>
      <p className="muted">{rule.label}</p>
      {labels.map((label, i) => (
        <Field key={label} label={label} hint={i === labels.length - 1 ? hint : undefined} inputMode="numeric" required value={typed[i]} onChange={(e) => setTyped(typed.map((old, j) => (i === j ? e.target.value : old)))} />
      ))}
      <FormError message={error ?? (fitsRule(rule, next) ? null : t('Shkruaj një numër nga {min} deri {max}.', { min, max }))} />
      <button className="button button--accent" disabled={busy || !fitsRule(rule, next)}>{busy ? t('Po ruhet…') : t('Ruaje dhe miratoje')}</button>
    </form>
  );
}

/** For everything that isn't a number: the trainer writes what is wrong, and Claude proposes it again. */
function Comment({ id, saved, onDone, onClose }: { id: number; saved: string; onDone: () => Promise<void>; onClose: () => void }) {
  const field = useId();
  const [comment, setComment] = useState(saved);
  const { busy, error, submit } = useSubmit(async () => {
    await decideProposal(id, 'commented', { comment });
    onClose();
    await onDone();
  });
  return (
    <form className="form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={field}>{t('Çfarë duhet ndryshuar?')}</label>
        <textarea id={field} rows={4} required maxLength={1000} aria-describedby={`${field}-hint`} value={comment} onChange={(e) => setComment(e.target.value)} />
        <small id={`${field}-hint`}>{t('Claude e rregullon kur ia kërkon te projekti.')}</small>
      </div>
      <FormError message={error} />
      <button className="button button--accent" disabled={busy || !comment.trim()}>{busy ? t('Po ruhet…') : t('Ruaje shënimin')}</button>
    </form>
  );
}

interface IdeaProps extends ProposalProps { step: BuildStep; state: ReactNode; canStart: boolean }

/** An accepted idea, with the one thing the super admin can do with it now. */
function Idea({ proposal: p, step, state, canStart, isSuper, onDone }: IdeaProps) {
  const [problem, setProblem] = useState<BuildProblem>();
  const start = useSubmit(async () => {
    const found = await startBuild(p.id);
    setProblem(found);
    await onDone(found ? '' : t('U nis. Claude po e ndërton në një bisedë të re te projekti.'));
  });
  const undo = useSubmit(async () => {
    await decideProposal(p.id, 'open');
    await onDone(t('U kthye te propozimet që presin.'));
  });
  const about = {
    waiting: p.reason,
    building: p.build_started_at && t('Nisi më {moment}. Claude të shkruan kur të jetë gati.', { moment: formatMoment(p.build_started_at) }),
    ready: t('Shikoje te biseda dhe thuaj po ose çfarë duhet ndryshuar.'),
    live: p.built_at && t('Që nga {day}.', { day: formatDay(p.built_at) }),
  }[step];
  const stuck = isStuck(p);
  const busy = start.busy || undo.busy;
  return (
    <li className="knowledge__idea">
      <span>
        <b><span className="knowledge__number">{numberOf(p)}</span> {p.title}</b>
        <small>{stuck ? t('Claude nuk ka dërguar gjë ende. Shiko bisedën, ose nise përsëri.') : about}</small>
        <FormError message={start.error ?? undo.error ?? (problem ? buildProblems[problem] : null)} />
      </span>
      {state}
      {isSuper && step !== 'live' && (
        <span className="knowledge__row-buttons">
          {canStart && (step === 'waiting' || stuck) && <button type="button" className="button button--accent" disabled={busy} aria-label={t('Ndërtoje: {name}', { name: p.title })} onClick={() => start.submit()}>{start.busy ? t('Po niset…') : stuck ? t('Nise përsëri') : t('Ndërtoje')}</button>}
          {p.build_url && <a className={step === 'ready' ? 'button button--accent' : 'button button--quiet'} href={p.build_url} target="_blank" rel="noreferrer" aria-label={t('Hap bisedën: {name}', { name: p.title })}>{t('Hap bisedën')}</a>}
          {step === 'waiting' && <button type="button" className="button button--quiet" disabled={busy} aria-label={t('Ktheje prapa: {name}', { name: p.title })} onClick={() => undo.submit()}>{t('Ktheje prapa')}</button>}
        </span>
      )}
    </li>
  );
}

function Decided({ proposal: p, isSuper, onDone }: ProposalProps) {
  const { busy, error, submit } = useSubmit(async () => {
    await decideProposal(p.id, 'open');
    await onDone(t('U kthye te propozimet që presin.'));
  });
  const rule = ruleOf(p);
  return (
    <li>
      <span>
        <b><span className="knowledge__number">{numberOf(p)}</span> {p.title}</b>
        <small>{[p.kind === 'rule' && rule && `${rule.label}, ${ruleText(rule, p.change.value)}`, p.decided_at && formatDay(p.decided_at)].filter(Boolean).join('. ')}</small>
        <FormError message={error} />
      </span>
      {isSuper && <button type="button" className="button button--quiet" disabled={busy} onClick={() => submit()}>{t('Ktheje prapa')}</button>}
    </li>
  );
}

/** Claude reads the parts of a book in any order and tells nothing until the end, so only the time is known. */
function readingFor(start: string): string {
  const minutes = Math.floor((Date.now() - Date.parse(start)) / 60_000);
  const since = minutes < 1 ? t('Sapo nisi.') : minutes < 60 ? t('Nisi para {minutes} min.', { minutes }) : t('Nisi më {moment}.', { moment: formatMoment(start) });
  return `${since} ${t('Zgjat zakonisht deri në një orë. Mund ta mbyllësh faqen.')}`;
}

interface SourceProps { source: Source; sending: boolean; pages?: Pages; problem: string | null; onRead?: () => void; onDeleted: () => Promise<void> }

function SourceRow({ source, sending, pages, problem, onRead, onDeleted }: SourceProps) {
  const { kind, title, url, body, file_path, created_at, read_at, proposals } = source;
  const busy = sending || isReading(source);
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const show = useSubmit(async () => {
    // Opened before the answer comes, or the browser blocks the new tab.
    const tab = window.open('', '_blank');
    try {
      const address = await fileAddress(file_path!);
      if (tab) { tab.opener = null; tab.location.href = address; } else location.href = address;
    } catch (e) {
      tab?.close();
      throw e;
    }
  });
  const remove = useSubmit(async () => { await deleteSource(source); await onDeleted(); });

  return (
    <li className="knowledge__source">
      <span>
        <b>{title}</b>
        <small>{[sourceKinds[kind], formatDay(created_at), read_at && t('{n} {n:propozim|propozime}', { n: proposals })].filter(Boolean).join('. ')}</small>
      </span>
      {!busy && <span className={read_at ? 'tag tag--good' : 'tag tag--warn'}>{read_at ? t('U lexua') : t('Pret leximin')}</span>}
      <span className="knowledge__row-buttons">
        {onRead && !read_at && !busy && <button type="button" className="button button--accent" aria-label={t('Lexo: {name}', { name: title })} onClick={onRead}>{t('Lexoje')}</button>}
        {kind === 'link'
          ? <a className="button button--quiet" href={url!} target="_blank" rel="noreferrer" aria-label={t('Hap: {name}', { name: title })}>{t('Hape')}</a>
          : <button type="button" className="button button--quiet" disabled={show.busy} aria-label={t('Hap: {name}', { name: title })} onClick={() => (kind === 'note' ? setOpen(true) : show.submit())}>{t('Hape')}</button>}
        {!busy && <button type="button" className="button button--quiet" aria-label={t('Fshi: {name}', { name: title })} onClick={() => setAsking(true)}>{t('Fshi')}</button>}
      </span>
      <FormError message={show.error ?? (busy ? null : problem)} />
      {sending && (pages && pages.done < pages.all
        ? <Progress label={t('Po përgatitet për lexim')} value={pages.done / pages.all} note={t('Faqja {done} nga {all}. Mos e mbyll faqen.', { ...pages })} />
        : <Progress label={t('Po i dërgohet Claude')} note={t('Zgjat pak. Mos e mbyll faqen.')} />)}
      {!sending && isReading(source) && <Progress label={t('Claude po e lexon')} note={readingFor(source.reading!.started_at)} />}
      {open && <Sheet title={title} onClose={() => setOpen(false)}><p className="knowledge__note">{body}</p></Sheet>}
      {asking && (
        <Sheet title={t('Fshi burimin')} onClose={() => setAsking(false)}>
          <ConfirmBox label={t('Fshi burimin')} no={t('Jo')} yes={remove.busy ? t('Po fshihet…') : t('Fshi')} danger busy={remove.busy} onNo={() => setAsking(false)} onYes={() => remove.submit()}>
            {t('Ta fshijmë "{title}"? Skedari humbet, por propozimet nga ai mbeten.', { title })}
          </ConfirmBox>
          <FormError message={remove.error} />
        </Sheet>
      )}
    </li>
  );
}
