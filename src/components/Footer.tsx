import { Link } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { Brand } from './Brand';
import { LanguageSwitch } from './LanguageSwitch';
import { contactEmail } from '../data/contact';
import { t } from '../i18n';

export function Footer() {
  const { status } = useAuth();
  return (
    <footer className="site-footer gutter">
      <div className="site-footer__row">
        <Brand />
        <p>{t('Këshillat nuk zëvendësojnë mjekun. Nëse ke dhimbje, sëmundje ose je shtatzënë, pyet mjekun para se të fillosh.')}</p>
        <nav aria-label={t('Më shumë')}><Link to="/ushtrimet">{t('Ushtrimet')}</Link><Link to="/kushtet">{t('Kushtet')}</Link><Link to="/privatesia">{t('Privatësia')}</Link>{status === 'in' ? <Link to="/mesazhet">{t('Na shkruaj')}</Link> : contactEmail && <a href={`mailto:${contactEmail}`}>{contactEmail}</a>}<LanguageSwitch /></nav>
      </div>
    </footer>
  );
}
