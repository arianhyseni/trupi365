import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { readOpenClass } from '../account/openClass';
import type { SavedHealth } from '../account/options';
import { pages, type PageLink } from '../data/pages';
import { mustAsk, type Caution } from '../lib/cautions';
import { t } from '../i18n';
import { FormPage } from './FormParts';
import { Rich } from './Rich';

/** What the link to an activity carries when the page before it has shown the cautions. */
export const sure = { sure: true };

export const CautionList = ({ cautions }: { cautions: Caution[] }) => (
  <div className="cautions">
    <b>{t('Para se të fillosh')}</b>
    <ul>{cautions.map(({ id, text }) => <li key={id}>{text}</li>)}</ul>
  </div>
);

/** Why no activity starts yet, and what the member can do. */
export const AskFirst = ({ reason }: { reason: NonNullable<ReturnType<typeof mustAsk>> }) => (
  <div className="cautions">
    {reason === 'pregnancy'
      ? <p><Rich text="<b>Pyet së pari mjekun ose maminë.</b> Gjatë shtatzënisë, vetëm ata mund të thonë cila lëvizje është e mirë për ty." /></p>
      : <p><Rich text="<b>Fol me mjekun para se të fillosh.</b> Pastaj konfirmoje te Java ime, dhe aktivitetet hapen." /></p>}
    <div className="form__buttons">
      {reason === 'doctor' && <Link className="button button--accent" to="/java-ime">{t('Hap Java ime')}</Link>}
      <Link className="button button--quiet" to="/profili#shendeti">{t('Ndrysho përgjigjet')}</Link>
    </div>
  </div>
);

/** Pain leaves too few exercises for this activity. */
export const TooSore = ({ title }: { title: string }) => (
  <FormPage title={title} back={pages.activities}>
    <div className="cautions">
      <p>{t('Pa ushtrimet që i ngarkojnë pjesët që të dhembin, mbeten shumë pak. Zgjidh një aktivitet tjetër.')}</p>
      <div className="form__buttons"><Link className="button button--quiet" to="/profili#shendeti">{t('Ndrysho përgjigjet')}</Link></div>
    </div>
  </FormPage>
);

interface Props {
  title: string;
  health: SavedHealth | null;
  cautions: Caution[];
  back?: PageLink;
  /** The activity itself. It starts once the member has read the cautions. */
  children: ReactNode;
}

/** Stands before an activity: shows what speaks against it today, and lets the member decide. */
export function Before({ title, health, cautions: now, back = pages.activities, children }: Props) {
  const { state, pathname, search } = useLocation();
  const userId = useAuth().user?.id;
  // Decided once, so nothing comes between the activity and its last screen when it is saved.
  const [cautions] = useState(now);
  const [going, setGoing] = useState(() => !cautions.length || state?.sure === true || (userId !== undefined && readOpenClass(userId)?.path === pathname + search));
  const reason = mustAsk(health);
  if (!reason && going) return children;
  return (
    <FormPage title={title} back={back}>
      {reason ? <AskFirst reason={reason} /> : (
        <>
          <CautionList cautions={cautions} />
          <p>{t('Vendimi është yti. Nëse vazhdon, nis lehtë dhe ndalo kur ndien dhimbje.')}</p>
          <div className="form__buttons">
            <button type="button" className="button button--accent" onClick={() => setGoing(true)}>{t('Vazhdo gjithsesi')}</button>
            <Link className="button button--quiet" to={back.to}>{t('Jo sot')}</Link>
          </div>
        </>
      )}
    </FormPage>
  );
}
