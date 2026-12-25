import { Link, useLocation } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { useAdminRole } from '../account/useAdminRole';
import { Brand } from './Brand';

export function Header() {
  const { pathname, search } = useLocation();
  const { status } = useAuth();
  const adminRole = useAdminRole();
  return (
    <header className="site-header gutter">
      <div className="site-header__row">
        <Link to="/"><Brand /></Link>
        {status === 'in' ? (
          <nav aria-label="Menyja">
            <Link to="/java-ime" aria-current={pathname === '/java-ime' ? 'page' : undefined}>Java ime</Link>
            <Link to="/kalendari" aria-current={pathname === '/kalendari' ? 'page' : undefined}>Kalendari</Link>
            {adminRole && <Link to="/admin" aria-current={pathname.startsWith('/admin') ? 'page' : undefined}>Admin</Link>}
          </nav>
        ) : pathname === '/' ? (
          <Link to={{ search, hash: 'si' }}>Si funksionon</Link>
        ) : (
          pathname !== '/hyr' && <Link to="/hyr">Hyr</Link>
        )}
      </div>
    </header>
  );
}
