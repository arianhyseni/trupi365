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
          <Link to="/java-ime">Java ime</Link>
        ) : pathname === '/' ? (
          <Link to={{ search, hash: 'si' }}>Si funksionon</Link>
        ) : (
          pathname !== '/hyr' && <Link to="/hyr">Hyr</Link>
        )}
      </div>
    </header>
  );
}
