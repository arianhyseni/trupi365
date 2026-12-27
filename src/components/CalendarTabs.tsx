import { NavLink } from 'react-router';
import { t } from '../i18n';

/** Changes between the calendar, the year and the progress page. */
export const CalendarTabs = () => (
  <nav className="tabs" aria-label={t('Kalendari, viti dhe progresi')}>
    <NavLink to="/kalendari">{t('Kalendari')}</NavLink>
    <NavLink to="/viti">{t('Viti')}</NavLink>
    <NavLink to="/progresi">{t('Progresi')}</NavLink>
  </nav>
);
