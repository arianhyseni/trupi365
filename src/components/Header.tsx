import { Link, useLocation } from 'react-router';
import { useAuth } from '../account/AuthProvider';

export function Header() {
  const { pathname, search } = useLocation();
  const { status } = useAuth();
  return (
    <header className="site-header gutter">
      <div className="site-header__row">
        <Link className="brand" to="/">Trupi365</Link>
        {status === 'in' ? (
          <nav aria-label="Menyja">
            <Link to="/java-ime" aria-current={pathname === '/java-ime' ? 'page' : undefined}>Java ime</Link>
            <Link to="/kalendari" aria-current={pathname === '/kalendari' ? 'page' : undefined}>Kalendari</Link>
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
