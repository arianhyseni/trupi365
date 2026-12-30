import { Link, useLocation } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { useMember } from '../account/member';
import chat from '../assets/objects/chat.webp';
import chatSmall from '../assets/objects/chat-small.webp';
import { contactEmail } from '../data/contact';
import { isFocused, pages, type PageLink } from '../data/pages';
import { sportLooks } from '../data/sportLooks';
import { t } from '../i18n';
import { Brand } from './Brand';
import { Icon } from './Icon';
import { LanguageSwitch } from './LanguageSwitch';
import { ThemeSwitch } from './ThemeSwitch';

const memberPages: PageLink[] = [pages.week, pages.calendar, pages.progress, pages.exercises, pages.own, pages.year, pages.timer, pages.travel, pages.test, pages.food, pages.sleep, pages.profile];
const visitorPages: PageLink[] = [pages.exercises, pages.signIn, pages.join];
const equipment = [sportLooks.fitness, sportLooks.aerobics, sportLooks.hiit, sportLooks.crossfit, sportLooks.other];

export function Footer() {
  const { pathname } = useLocation();
  const isMember = useAuth().status === 'in';
  const sport = useMember()?.sport;
  const shown = isMember ? memberPages.filter((link) => link !== pages.timer || sport === 'hiit') : visitorPages;
  // Nothing to press by accident under a workout.
  if (isMember && isFocused(pathname)) return null;
  return (
    <footer className="site-footer" data-member={isMember}>
      <div className="site-footer__row">
        <div className="site-footer__about">
          <Brand />
          <p className="site-footer__say">{t('Stërvitje në shqip')}</p>
          <p><Icon name="heart" /><span>{t('Këshillat nuk zëvendësojnë mjekun. Nëse ke dhimbje, sëmundje ose je shtatzënë, pyet mjekun para se të fillosh.')}</span></p>
        </div>
        <div>
          <nav className="site-footer__pages" aria-label={t('Faqet')}>
            {shown.map(({ page, name, to, icon }) => <Link key={to} to={to} data-colors={page}><i><Icon name={icon} /></i>{name}</Link>)}
          </nav>
          {!isMember && <div className="site-footer__shelf">{equipment.map((look) => <img key={look.withName} src={look.tiny} alt="" width="240" height="240" loading="lazy" />)}</div>}
        </div>
        {/* Members have it under "Më shumë" and on "Profili im". */}
        {!isMember && (
          <div className="site-footer__chat" data-colors="chat">
            <img src={chatSmall} srcSet={`${chatSmall} 520w, ${chat} 1038w`} sizes="260px" alt="" loading="lazy" />
            <h2>{t('Ke një pyetje?')}</h2>
            {contactEmail && <a className="button" href={`mailto:${contactEmail}`}><Icon name="mail" />{t('Na shkruaj')}</a>}
            {contactEmail && <small>{contactEmail}</small>}
          </div>
        )}
      </div>
      <div className="site-footer__end">
        <span>Trupi365, {new Date().getFullYear()}</span>
        <Link className="button button--quiet" to="/kushtet"><Icon name="page" />{t('Kushtet')}</Link>
        <Link className="button button--quiet" to="/privatesia"><Icon name="lock" />{t('Privatësia')}</Link>
        <ThemeSwitch />
        <LanguageSwitch />
      </div>
    </footer>
  );
}
