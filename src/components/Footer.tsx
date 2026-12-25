import { Link } from 'react-router';
import { Brand } from './Brand';

export function Footer() {
  return (
    <footer className="site-footer gutter">
      <div className="site-footer__row">
        <Brand />
        <p>Këshillat nuk zëvendësojnë mjekun. Nëse ke dhimbje, sëmundje ose je shtatzënë, pyet mjekun para se të fillosh.</p>
        <nav aria-label="Më shumë"><Link to="/ushtrimet">Ushtrimet</Link><Link to="/kushtet">Kushtet</Link><Link to="/privatesia">Privatësia</Link></nav>
      </div>
    </footer>
  );
}
