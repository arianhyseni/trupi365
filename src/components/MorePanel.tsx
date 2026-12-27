import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useNewMessages } from '../account/chat';
import { useMember } from '../account/member';
import { useSignOut } from '../account/useSignOut';
import chat from '../assets/objects/chat.webp';
import food from '../assets/objects/food.webp';
import moon from '../assets/objects/moon.webp';
import program from '../assets/objects/program.webp';
import stopwatch from '../assets/objects/stopwatch.webp';
import suitcase from '../assets/objects/suitcase.webp';
import test from '../assets/objects/test.webp';
import year from '../assets/objects/year.webp';
import { pages, type PageLink } from '../data/pages';
import { t } from '../i18n';
import { Icon } from './Icon';
import { LanguageSwitch } from './LanguageSwitch';

export const moreId = 'more-pages';

/** The pages that have no tab of their own. Sleep and food stand here only on a phone. */
const tiles: { link: PageLink; image: string }[] = [
  { link: pages.sleep, image: moon }, { link: pages.year, image: year }, { link: pages.own, image: program }, { link: pages.test, image: test },
  { link: pages.food, image: food }, { link: pages.timer, image: stopwatch }, { link: pages.travel, image: suitcase }, { link: pages.chat, image: chat },
];

/** Opens under the menu, and on a phone over the bar at the bottom. */
export function MorePanel({ open, onClose }: { open: boolean; onClose: () => void }): ReactNode {
  const sport = useMember()?.sport;
  const { answers } = useNewMessages();
  const { busy, signOut } = useSignOut();
  return (
    <>
      <div className="more-veil" data-open={open} onClick={onClose} />
      <div className="more" id={moreId} role="group" aria-label={t('Më shumë')} data-open={open} data-timer={sport === 'hiit'}>
        <div className="more__tiles">
          {tiles.filter(({ link }) => link !== pages.timer || sport === 'hiit').map(({ link: { page, name, to }, image }) => (
            <Link key={to} to={to} className="more__tile" data-colors={page} data-waiting={page === 'chat' && answers > 0} onClick={onClose}><img src={image} alt="" loading="lazy" /><b>{name}</b></Link>
          ))}
        </div>
        <div className="more__row">
          <Link className="button button--quiet" to="/privatesia"><Icon name="lock" />{t('Privatësia')}</Link>
          <Link className="button button--quiet" to="/kushtet"><Icon name="page" />{t('Kushtet')}</Link>
          <LanguageSwitch />
          <button type="button" className="button button--quiet" disabled={busy} onClick={() => signOut()}><Icon name="leave" />{t('Dil')}</button>
        </div>
      </div>
    </>
  );
}
