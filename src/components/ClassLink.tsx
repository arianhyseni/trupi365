import { Link } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { readOpenClass } from '../account/openClass';
import { t } from '../i18n';

/** Starts a guided class, or goes back to the one that is still open. */
export function ClassLink({ to, label = t('Fillo orën'), state }: { to: string; label?: string; /** What the next page should know. */ state?: unknown }) {
  const userId = useAuth().user?.id;
  const open = userId ? readOpenClass(userId) : null;
  return (
    <div className="start">
      <Link className="button button--accent button--big" to={open?.path ?? to} state={state}>{open ? t('Vazhdo orën') : label}</Link>
      {open && <p className="muted">{t('Ora pret aty ku e le.')}</p>}
    </div>
  );
}
