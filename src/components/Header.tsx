import { useEffect, useLayoutEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { useNewMessages } from '../account/chat';
import { hasSavedSession } from '../account/supabase';
import { useMember } from '../account/member';
import { useAdminRole } from '../account/useAdminRole';
import { isFocused, pageOf, pages, type PageLink, type PageName } from '../data/pages';
import { t } from '../i18n';
import { usePing } from '../lib/usePing';
import { useFit } from '../lib/useFit';
import { Brand } from './Brand';
import { Face } from './Face';
import { Icon } from './Icon';
import { LanguageSwitch } from './LanguageSwitch';
import { ThemeSwitch } from './ThemeSwitch';
import { MorePanel, moreId } from './MorePanel';

const memberMenu: PageLink[] = [pages.week, pages.calendar, pages.progress, pages.exercises, pages.food, pages.sleep];
const memberDock = memberMenu.slice(0, 4);
const visitorMenu: PageLink[] = [pages.exercises, pages.signIn, pages.join];

/** The menu on top, and on a phone the bar at the bottom. The open tab has the color of its page. */
export function Header() {
  const { pathname } = useLocation();
  const { status } = useAuth();
  const member = useMember();
  const adminRole = useAdminRole();
  const news = useNewMessages();
  const { members, answers } = news;
  usePing(news, pathname);
  /** The address on which "Më shumë" was opened. On another page it is closed again. */
  const [moreAt, setMoreAt] = useState<string | null>(null);
  const open = moreAt === pathname;
  const page = pageOf(pathname);
  const dock = useFit();
  const isMember = status === 'in';
  /** Whether to show a menu yet. Without a saved session it can only be the one for visitors. */
  const known = status !== 'loading' || !hasSavedSession();

  // The colors belong to the whole page, also to the ends of a long scroll on a phone.
  useLayoutEffect(() => {
    if (page) document.documentElement.dataset.page = page;
    else delete document.documentElement.dataset.page;
  }, [page]);

  useEffect(() => {
    if (!open) return;
    const close = () => setMoreAt(null);
    const rest = document.querySelectorAll<HTMLElement>('main, .site-footer');
    rest.forEach((part) => { part.inert = true; });
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      close();
      [...document.querySelectorAll<HTMLElement>(`[aria-controls="${moreId}"]`)].find((button) => button.offsetParent !== null || getComputedStyle(button).position === 'fixed')?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      rest.forEach((part) => { part.inert = false; });
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const tab = ({ page: own, name, to, icon }: PageLink) => (
    <Link key={to} to={to} data-colors={own} aria-current={open ? undefined : pathname === to ? 'page' : isCurrent(own, page) ? 'true' : undefined}><Icon name={icon} /><span>{name}</span></Link>
  );
  const inMore = !open && isMember && page !== undefined && page !== 'profile' && page !== 'admin' && page !== 'firstDay' && page !== 'run';
  const more = (shown: PageLink[]) => (
    <button type="button" className="tab-more" aria-expanded={open} aria-controls={moreId} data-current={inMore && !shown.some((item) => isCurrent(item.page, page))} data-waiting={answers > 0} onClick={() => setMoreAt(open ? null : pathname)}>
      <Icon name={open ? 'close' : 'more'} /><span>{t('Më shumë')}</span>{answers > 0 && <span className="visually-hidden">{t('Ke një përgjigje të re')}</span>}
    </button>
  );

  return (
    <>
      <header className="site-header" data-focused={isFocused(pathname)}>
        <Link className="site-header__brand" to="/"><Brand /></Link>
        {known && (
          <nav className="menu" aria-label={t('Menyja')}>
            {(isMember ? memberMenu : visitorMenu).map(tab)}
            {isMember && more(memberMenu)}
          </nav>
        )}
        <div className="site-header__side">
          {adminRole && (
            <Link className="site-header__admin" to="/admin" aria-current={page === 'admin' ? 'true' : undefined} aria-label={members > 0 ? t('Admin, mesazhe të reja') : undefined} data-waiting={members > 0}><Icon name="admin" /><span>Admin</span></Link>
          )}
          <ThemeSwitch short />
          <LanguageSwitch short />
          {known && !isMember && pathname === '/' && <Link className="site-header__in" to="/hyr"><Icon name="person" />{t('Hyr')}</Link>}
          {isMember && (
            <Link className="site-header__me" to="/profili" aria-label={t('Profili im')} aria-current={page === 'profile' ? 'page' : undefined}>
              {member ? <Face avatar={member.avatar} name={member.first_name} /> : <Icon name="person" />}<span>{t('Profili im')}</span>
            </Link>
          )}
        </div>
      </header>
      {isMember && <MorePanel open={open} onClose={() => setMoreAt(null)} />}
      {known && pathname !== '/' && page !== 'admin' && !isFocused(pathname) && (
        <nav className="dock" ref={dock} aria-label={t('Menyja')}>
          {(isMember ? memberDock : visitorMenu).map(tab)}
          {isMember && more(memberDock)}
        </nav>
      )}
    </>
  );
}

const isCurrent = (own: PageName, page: PageName | undefined) => own === page;
