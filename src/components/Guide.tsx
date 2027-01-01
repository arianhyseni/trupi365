import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Account } from '../account/data';
import type { Profile } from '../account/options';
import { useWeights } from '../account/weights';
import bag from '../assets/objects/gym-bag.webp';
import calendar from '../assets/objects/calendar.webp';
import medal from '../assets/objects/medal.webp';
import moon from '../assets/objects/moon.webp';
import plates from '../assets/objects/progress.webp';
import { pages } from '../data/pages';
import { todayIso } from '../lib/date';
import { goalStart, messageFor, type GoalProgress, type Message, type Win } from '../lib/memberGuide';
import { asUsual, keepGuide, praise, putAway, readGuide } from '../lib/guideMemory';
import { posterOfWin } from '../lib/successPoster';
import { formatNumber } from '../lib/text';
import { toast } from '../lib/toast';
import type { SavedWorkout } from '../lib/training';
import { t } from '../i18n';
import { GoalSheet, WeekSheet } from './PartForms';
import { SuccessPoster } from './SuccessPoster';

export interface GuideProps extends Pick<Account, 'health' | 'own' | 'lastTest'> {
  profile: Profile;
  reload: () => Promise<void>;
  /** The member chose something that changes the workouts of the week. */
  onChange: () => void;
}

interface Look {
  colors: 'progress' | 'chat' | 'run' | 'calendar';
  image: string;
  title: string;
  text?: string;
  /** From 0 to 1. */
  share?: number;
  buttons?: ReactNode;
}

function goalText({ unit, done, of }: GoalProgress): string {
  const values = { done: formatNumber(Math.min(done, of)), of: formatNumber(of) };
  return unit === 'kg' ? t('Qëllimi: {done} nga {of} kg', values) : unit === 'percent' ? t('Qëllimi: {done} nga {of}% më fort', values) : t('Qëllimi: {done} nga {of} javë', values);
}

const winTitle = (win: Win) => (win.kind === 'count' ? (win.count === 1 ? t('Stërvitja e parë!') : t('{count} stërvitje!', { count: win.count }))
  : win.kind === 'weeks' ? t('{count} javë të plota!', { count: win.weeks }) : win.kind === 'half' ? t('Gjysma e rrugës!') : t('E arrite qëllimin!'));

/** One short message at the top of "Java ime": a warning, a welcome back, praise or the next step. The rules are in lib/memberGuide.ts. */
export function Guide({ profile, health, own, lastTest, reload, onChange, planned, workouts }: GuideProps & { planned: number; workouts: SavedWorkout[] }) {
  const today = todayIso();
  const number = profile.member_number;
  const { notes } = useWeights({ remembered: true });
  const [, refresh] = useState(0);
  const [open, setOpen] = useState<'goal' | 'days' | Win | null>(null);
  const input = { profile, health, training: { today, workouts }, planned, own: own !== null, notes, lastTest, memory: readGuide(number) };
  const start = goalStart(input);
  const startText = JSON.stringify(start);
  useEffect(() => { keepGuide(number, { goal: JSON.parse(startText) }); }, [number, startText]);

  const message = messageFor(input);
  const away = (kind: string) => () => { putAway(number, kind, today); refresh((n) => n + 1); };
  const usual = (id: string) => () => { asUsual(number, id); onChange(); toast({ look: 'saved', title: t('Stërvitja mbetet si zakonisht') }); };
  const fine = (kind: string) => <button type="button" data-main onClick={away(kind)}>{t('Në rregull')}</button>;
  const asBefore = (may: boolean, id: string) => may && <button type="button" onClick={usual(id)}>{t('Si zakonisht')}</button>;
  const notNow = (kind: string) => <button type="button" onClick={away(kind)}>{t('Jo tani')}</button>;

  const rest = (
    <>
      <button type="button" data-main onClick={() => { away('today')(); toast({ look: 'saved', image: moon, title: t('Pushim i mirë'), text: t('Stërvitja të pret.') }); }}>{t('Pushoj sot')}</button>
      <button type="button" onClick={away('rest')}>{t('Vazhdoj')}</button>
    </>
  );

  const { colors, image, title, text, share, buttons } = lookOf(message);
  return (
    <section className="guide" data-colors={colors} data-kind={message.kind} aria-label={t('Udhëzuesi')}>
      <img src={image} alt="" />
      <div>
        <p className="guide__title">{title}</p>
        {text && <p>{text}</p>}
        {share !== undefined && <i className="guide__bar"><i style={{ width: `${Math.round(100 * Math.min(1, share))}%` }} /></i>}
        {buttons && <div className="guide__do">{buttons}</div>}
      </div>
      {open === 'goal' && <GoalSheet {...{ profile, health, reload }} onClose={() => setOpen(null)} />}
      {open === 'days' && <WeekSheet {...{ profile, reload }} onClose={() => setOpen(null)} />}
      {typeof open === 'object' && open && <Shared win={open} today={today} onClose={() => setOpen(null)} />}
    </section>
  );

  function lookOf(m: Message): Look {
    switch (m.kind) {
      case 'row': return {
        colors: 'run', image: moon, title: t('{count} ditë pa pushim', { count: m.days }), text: m.today ? t('Nesër më mirë pusho.') : t('Sot më mirë pusho.'),
        buttons: m.today ? fine('today') : rest,
      };
      case 'load': return { colors: 'run', image: moon, title: t('Shumë më tepër se zakonisht'), text: t('Pusho një ditë.'), buttons: rest };
      case 'tired': return { colors: 'run', image: moon, title: t('Sot një seri më pak'), text: t('Dy stërvitjet e fundit ishin të rënda.'), buttons: <>{fine(m.id)}{asBefore(m.may, m.id)}</> };
      case 'health': return {
        colors: 'chat', image: bag, title: t('Mirë se u ktheve!'), text: t('A ka ndryshuar shëndeti yt?'),
        buttons: <><button type="button" data-main onClick={away(`health ${m.last}`)}>{t('Jo')}</button><Link to="/profili#shendeti" onClick={() => putAway(number, `health ${m.last}`, today)}>{t('Po')}</Link></>,
      };
      case 'back': return {
        colors: 'chat', image: bag, title: t('Mirë se u ktheve!'),
        text: own ? t('Nis lehtë.') : m.easy === 'first' ? t('Sot nisim lehtë.') : m.easy === 'week' ? t('Po nisim me një javë të lehtë.') : m.easy === 'weeks' ? t('Po nisim me dy javë të lehta.') : t('Po nisim me katër javë të lehta.'),
        buttons: <>{fine(`back ${m.last}`)}{asBefore(m.may, m.last)}</>,
      };
      case 'days': return {
        colors: 'chat', image: calendar, title: t('Të përshtaten më mirë {count} ditë?', { count: m.days }),
        buttons: <><button type="button" data-main onClick={() => setOpen('days')}>{t('Ndrysho')}</button>{notNow('days')}</>,
      };
      case 'win': return {
        colors: 'calendar', image: medal, title: winTitle(m.win), text: t('Bravo, {first_name}!', { first_name: profile.first_name }),
        buttons: <><button type="button" data-main onClick={() => setOpen(m.win)}>{t('Shpërndaje')}</button><button type="button" onClick={() => { praise(number, m.win.id); refresh((n) => n + 1); }}>{t('Mbyll')}</button></>,
      };
      case 'nextGoal': return {
        colors: 'progress', image: plates, title: t('Cili është qëllimi i radhës?'),
        buttons: <><button type="button" data-main onClick={() => setOpen('goal')}>{t('Zgjidhe')}</button>{notNow('nextGoal')}</>,
      };
      case 'stuck': {
        const { title: what, to, state, label } = {
          food: { title: t('Pesha nuk po lëviz. Shiko ushqimin.'), to: pages.food.to, state: undefined, label: t('Ushqimi') },
          walk: { title: t('Pesha nuk po lëviz. Ec pak më shumë.'), to: pages.activities.to, state: undefined, label: t('Aktivitetet') },
          test: { title: t('Forca nuk po rritet. Testo nivelin tënd.'), to: '/testi', state: undefined, label: t('Shiko testin') },
          swap: { title: t('Forca nuk po rritet. Provo ushtrime të tjera.'), to: own ? `/programi-im/${own.id}` : '/fillimi/programi', state: own ? undefined : { step: 'change' }, label: t('Ndërroji') },
        }[m.offer];
        return { colors: 'progress', image: plates, title: what, buttons: <><Link data-main to={to} state={state} onClick={() => putAway(number, m.offer, today)}>{label}</Link>{notNow(m.offer)}</> };
      }
      case 'next': return {
        colors: 'progress', image: plates,
        title: m.first ? t('Nis me stërvitjen e parë') : m.left ? t('Edhe {count} stërvitje këtë javë', { count: m.left }) : t('Java u mbyll'),
        ...(m.goal ? { text: goalText(m.goal), share: m.goal.done / m.goal.of } : { text: m.left ? t('Hap pas hapi.') : t('Tani pusho.') }),
      };
    }
  }
}

/** Keeps the poster the same while its window is open. */
function Shared({ win, today, onClose }: { win: Win; today: string; onClose: () => void }) {
  const [poster] = useState(() => posterOfWin(win, today));
  return <SuccessPoster poster={poster} onClose={onClose} />;
}
