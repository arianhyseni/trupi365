import { Link, useLocation } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { useNewMessages } from '../account/chat';
import { useAdminRole } from '../account/useAdminRole';
import { Brand } from './Brand';
import { LanguageSwitch } from './LanguageSwitch';
import { t } from '../i18n';

interface MenuItem {
  name: string;
  to: string;
  /** Other pages that belong to this one. Its own subpages count by themselves. */
  also?: string[];
  /** Lines on a 24 by 24 grid. */
  icon: string;
}

const week: MenuItem = { name: t('Java ime'), to: '/java-ime', also: ['/stervitja', '/programi-im', '/gjumi', '/ushqimi', '/kohematesi'], icon: 'M8.5 12h7M5 6h3.5v12H5ZM19 6h-3.5v12H19ZM2 9.5v5M22 9.5v5' };
const calendar: MenuItem = { name: t('Kalendari'), to: '/kalendari', also: ['/viti', '/progresi'], icon: 'M7.5 3v4M16.5 3v4M3.5 10h17M6.5 5h11a3 3 0 0 1 3 3v9.5a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z' };
const admin: MenuItem = { name: 'Admin', to: '/admin', icon: 'M12 3l7.5 2.8v5.4c0 4.6-3 8-7.5 9.8-4.5-1.8-7.5-5.2-7.5-9.8V5.8ZM8.8 12l2.3 2.3 4.2-4.5' };
const profile: MenuItem = { name: t('Profili im'), to: '/profili', icon: 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6' };

export function Header() {
  const { pathname } = useLocation();
  const { status } = useAuth();
  const adminRole = useAdminRole();
  const { members } = useNewMessages();
  const current = ({ to, also }: MenuItem) => (pathname === to ? 'page' : pathname.startsWith(`${to}/`) || also?.includes(pathname) ? 'true' : undefined);
  return (
    <header className="site-header gutter">
      <div className="site-header__row">
        <Link to="/"><Brand /></Link>
        {status === 'in' ? (
          <div className="site-header__member">
            <nav aria-label={t('Menyja')}>
              {[week, calendar, ...(adminRole ? [admin] : []), profile].map((item) => (
                <Link key={item.to} to={item.to} aria-current={current(item)} aria-label={item === admin && members > 0 ? t('Admin, mesazhe të reja') : undefined} data-waiting={item === admin && members > 0}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={item.icon} /></svg>
                  <span>{item.name}</span>
                </Link>
              ))}
            </nav>
            <LanguageSwitch short />
          </div>
        ) : (
          <div className="site-header__visitor">
            <LanguageSwitch short />
            {pathname !== '/hyr' && <Link to="/hyr">{t('Hyr')}</Link>}
          </div>
        )}
      </div>
    </header>
  );
}
