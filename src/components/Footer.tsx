import { Link } from 'react-router';
import { Brand } from './Brand';
import { LanguageSwitch } from './LanguageSwitch';
import { CONTACT_EMAIL } from '../lib/contact';
import { t } from '../i18n';

export function Footer() {
  return (
    <footer className="site-footer gutter">
      <div className="site-footer__row">
        <Brand />
        <p>{t('Këshillat nuk zëvendësojnë mjekun. Nëse ke dhimbje, sëmundje ose je shtatzënë, pyet mjekun para se të fillosh.')}</p>
        <nav aria-label={t('Më shumë')}><Link to="/ushtrimet">{t('Ushtrimet')}</Link><Link to="/kushtet">{t('Kushtet')}</Link><Link to="/privatesia">{t('Privatësia')}</Link><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a><LanguageSwitch /></nav>
      </div>
    </footer>
  );
}
