import { Link, useLocation } from 'react-router';
import { useAuth } from '../account/AuthProvider';

const sections = [
  { id: 'ushtrimet', label: 'Ushtrimet' },
  { id: 'programet', label: 'Programet' },
  { id: 'mjetet', label: 'Mjetet' },
  { id: 'artikujt', label: 'Artikujt' },
];

export function Header() {
  const { pathname } = useLocation();
  const { status } = useAuth();
  return (
    <header className="site-header gutter">
      <div className="site-header__row">
        <Link className="brand" to="/">Trupi365</Link>
        <nav className="site-nav" aria-label="Menyja kryesore">
          {sections.map((s) => (
            <Link key={s.id} to={`/#${s.id}`} aria-current={pathname.startsWith(`/${s.id}/`) ? 'true' : undefined}>
              {s.label}
            </Link>
          ))}
        </nav>
        <div className="site-header__account">
          {status === 'in' ? (
            <Link className="button button--accent" to="/java-ime">Java ime</Link>
          ) : (
            <>
              <Link to="/hyr">Hyr</Link>
              <Link className="button button--accent" to="/regjistrohu">Regjistrohu falas</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
