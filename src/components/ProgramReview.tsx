import { useRef } from 'react';
import { useExerciseEdits } from '../account/exerciseEdits';
import { library } from '../data/library';
import { checks, severityOf, verdictOf, type Check, type Remark, type Severity, type Verdict } from '../lib/review';
import type { OwnDay } from '../lib/ownProgram';
import { lang, t } from '../i18n';

/** The six parts of the logo, clockwise from the top. */
const parts = ['M52.4 3.3L89.1 24.6L70.1 35.6L52.4 25.3Z', 'M91.5 28.7L91.5 71.2L72.5 60.2L72.5 39.7Z', 'M89.1 75.3L52.4 96.6L52.4 74.6L70.1 64.3Z', 'M47.6 96.6L10.8 75.3L29.8 64.3L47.6 74.6Z', 'M8.4 71.2L8.4 28.7L27.4 39.7L27.4 60.2Z', 'M10.8 24.6L47.6 3.3L47.6 25.3L29.8 35.6Z'];
const all = Object.keys(checks) as Check[];

/** Every severity has its own shape, so the color is not needed to tell them apart. */
const shapes: Record<Severity | 'fine', string> = {
  high: 'M6 1h6l5 5v6l-5 5H6l-5-5V6ZM8 4.5h2v6H8ZM8 12h2v2H8Z',
  middle: 'M9 1l8.5 15.5H.5ZM8 6.5h2v5H8ZM8 12.8h2v1.9H8Z',
  low: 'M9 1a8 8 0 1 1 0 16A8 8 0 1 1 9 1ZM8 4.2h2v2H8ZM8 7.8h2v6H8Z',
  fine: 'M9 1a8 8 0 1 1 0 16A8 8 0 1 1 9 1ZM7.9 13.1l5.6-6-1.5-1.4-4.1 4.5-1.9-1.8-1.4 1.4Z',
};
const severities: Record<Severity | 'fine', string> = { high: t('E lartë'), middle: t('E mesme'), low: t('E ulët'), fine: t('Në rregull') };

const verdicts: Record<Verdict, { title: string; text: string }> = {
  change: { title: t('Ndryshoje para se të fillosh'), text: t('Diçka këtu mund të të dëmtojë.') },
  almost: { title: t('Pothuaj gati'), text: t('Me pak ndryshime bëhet shumë më i mirë.') },
  good: { title: t('I mirë'), text: t('Mund ta ruash. Për notën A mungon pak.') },
  approved: { title: t('Aprovuar'), text: t('Nota A. Programi yt është gati për stërvitje.') },
};
/** Short, for the bar with the save button. */
export function verdictTitle(remarks: Remark[]) {
  const verdict = verdictOf(remarks);
  return verdict === 'change' ? t('Ndryshoje') : verdicts[verdict].title;
}

export const Mark = ({ kind, named }: { kind: Severity | 'fine'; named?: boolean }) => (
  <svg className={`mark is-${kind}`} viewBox="0 0 18 18" role={named ? 'img' : undefined} aria-label={named ? severities[kind] : undefined} aria-hidden={!named}><path fillRule="evenodd" d={shapes[kind]} /></svg>
);

/** The hexagon of the logo, one part for each check. It becomes a stamp with an A when all are fine. Null before the first exercise. */
export function Seal({ remarks, small }: { remarks: Remark[] | null; small?: boolean }) {
  const kinds = all.map((check) => (remarks ? severityOf(remarks, check) ?? 'fine' : 'empty'));
  const fine = kinds.filter((k) => k === 'fine').length;
  const approved = remarks?.length === 0;
  return (
    <svg className={approved && !small ? 'seal seal--approved' : 'seal'} viewBox={approved && !small ? '-12 -12 124 124' : '6 0 88 100'} role="img" aria-label={approved ? t('Nota A') : t('{count} nga 6 në rregull', { count: fine })}>
      {parts.map((d, i) => <path key={d} className={`is-${kinds[i]}`} d={d} />)}
      <text x="50" y={approved ? 62 : 58} fontSize={approved ? 36 : 23}>{approved ? 'A' : `${fine}/6`}</text>
      {approved && !small && (
        <>
          <defs><path id="seal-ring" d="M50 -4a54 54 0 1 1 -.1 0" /></defs>
          <text className="seal__words"><textPath href="#seal-ring" textLength="330">{`${t('APROVUAR')} • TRUPI365 • ${t('APROVUAR')} • TRUPI365 • `}</textPath></text>
        </>
      )}
    </svg>
  );
}

const byId = new Map(library.map((e) => [e.id, e]));

/** The English name of the exercise in a title, for the Albanian pages. */
function EnglishName({ id }: { id: string }) {
  const edits = useExerciseEdits();
  const english = edits.get(id)?.english ?? byId.get(id)?.english;
  return lang === 'sq' && english ? <small className="english-name" lang="en">{english}</small> : null;
}

interface Props {
  /** Null before the first exercise. */
  remarks: Remark[] | null;
  onFix: (days: OwnDay[]) => void;
  /** Takes back the last fix. */
  onUndo?: () => void;
}

/** What Trupi365 thinks of the member's own program, with a button that fixes each remark. */
export function ProgramReview({ remarks, onFix, onUndo }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  // The pressed button goes away together with its remark.
  const press = (action: () => void) => { heading.current?.focus({ preventScroll: true }); action(); };
  const { title, text } = remarks ? verdicts[verdictOf(remarks)] : { title: t('Vlerësimi'), text: t('Shto ushtrimin e parë dhe Trupi365 e vlerëson programin ndërsa e ndërton.') };
  return (
    <section className="card review" id="review" aria-label={t('Vlerësimi i programit')}>
      <div className="review__top">
        <Seal remarks={remarks} />
        <div role="status">
          <h2 ref={heading} tabIndex={-1}>{title}</h2>
          <p>{text}</p>
        </div>
      </div>
      {remarks && (
        <>
          <ul className="review__checks">
            {all.map((check) => <li key={check}><Mark kind={severityOf(remarks, check) ?? 'fine'} named />{checks[check]}</li>)}
          </ul>
          {onUndo && <button type="button" className="button button--quiet review__undo" onClick={() => press(onUndo)}>{t('Kthe ndryshimin e fundit')}</button>}
          <ul className="review__remarks">
            {remarks.map((r) => (
              <li key={r.id}>
                <span className={`review__severity is-${r.severity}`}><Mark kind={r.severity} />{severities[r.severity]}</span>
                <b>{r.title}{r.subject && <EnglishName id={r.subject} />}</b>
                <button type="button" className="button button--quiet" aria-label={`${r.fix.label}: ${r.title}`} onClick={() => press(() => onFix(r.fix.days))}>{r.fix.label}</button>
                <p>{r.why}</p>
              </li>
            ))}
          </ul>
          <p className="review__note">{t('Vlerësim automatik sipas rregullave të Trupi365. Nuk zëvendëson mjekun.')}</p>
        </>
      )}
    </section>
  );
}
