import { useState } from 'react';
import type { Profile, SavedHealth } from '../account/options';
import { sportLooks } from '../data/sportLooks';
import { addDays, todayIso, weekdayOf } from '../lib/date';
import { fasterWalk } from '../lib/fasterWalk';
import { restOffers, type RestChoice, type RestOffer } from '../lib/restDay';
import { weekStart } from '../lib/streak';
import type { SavedWorkout } from '../lib/training';
import type { WeekWorkout } from '../lib/week';
import { t } from '../i18n';
import { Choice } from './Choice';
import { ClassLink } from './ClassLink';
import { ExerciseStill } from './ExerciseStill';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { StopSigns } from './StopSigns';
import { FasterWalk, WalkPace } from './WalkPace';

type Effort = 'easy' | 'middle' | 'hard';

/** How hard it should feel: in a word on the choice, and in a sentence in its window. */
const efforts: Record<Effort, { name: string; feel: string }> = {
  easy: { name: t('Shumë lehtë'), feel: t('Mund të flasësh dhe të këndosh. Në fund je më i freskët se në fillim.') },
  middle: { name: t('Lodhje mesatare'), feel: t('Mund të flasësh, por jo të këndosh.') },
  hard: { name: t('I fortë'), feel: t('Mund të thuash vetëm disa fjalë pa marrë frymë.') },
};

const grow = t('Shto pak nga pak: më së shumti 10% më gjatë se vrapimi yt më i gjatë i 30 ditëve të fundit.');
const onceAWeek = t('Vetëm një herë në javë. Minutat e forta vlejnë dyfish.');

interface Look {
  name: string;
  effort: Effort;
  /** An exercise with a figure, or a picture. */
  figure?: string;
  image?: string;
  how: string;
  to?: string;
}

const looks: Record<RestChoice, Look> = {
  activeRest: { name: t('Pushim aktiv'), effort: 'easy', figure: 'treadmillWalk', how: t('Zgjidh çfarë të pëlqen: ecje, biçikletë ose not, nëse di të notosh.') },
  easyWalk: { name: t('Ecje e lehtë'), effort: 'easy', figure: 'treadmillWalk', how: t('Ec me ritmin tënd, më mirë jashtë.') },
  easyBike: { name: t('Biçikletë e lehtë'), effort: 'easy', figure: 'bike', how: t('Rrugë e sheshtë ose biçikletë fitnesi, me pak rezistencë.') },
  easySwim: { name: t('Not i lehtë'), effort: 'easy', image: sportLooks.swimming.alone, how: t('Vetëm nëse di të notosh. Pusho sa herë të duash.') },
  walk: { name: t('Ecje e shpejtë'), effort: 'middle', figure: 'treadmillWalk', how: t('Rreth 100 hapa në minutë. Mund ta ndash në disa pjesë gjatë ditës.') },
  walkRun: { name: t('Ecje dhe vrapim'), effort: 'middle', figure: 'highKnees', how: `${t('Vrapo ngadalë 1 minutë, pastaj ec 2 minuta. Përsërite.')} ${grow}` },
  run: { name: t('Vrapim'), effort: 'middle', figure: 'highKnees', how: grow },
  bike: { name: t('Biçikletë'), effort: 'middle', figure: 'bike', how: t('Jashtë ose në palestër, me ritëm të njëjtë.') },
  hardRun: { name: t('Vrapim i fortë'), effort: 'hard', figure: 'highKnees', how: `${t('Ngrohu 5 minuta me vrap të lehtë.')} ${onceAWeek} ${grow}` },
  hardBike: { name: t('Biçikletë e fortë'), effort: 'hard', figure: 'bike', how: `${t('Ngrohu 5 minuta lehtë.')} ${onceAWeek}` },
  aerobics: { name: t('Aerobi pa kërcime'), effort: 'middle', image: sportLooks.aerobics.alone, how: t('Orë e gatshme me hapa të thjeshtë. Faqja të udhëheq hap pas hapi.'), to: '/ora-e-aerobise?shtese=1' },
  hiit: { name: t('HIIT pa kërcime'), effort: 'hard', image: sportLooks.hiit.alone, how: `${t('Orë e gatshme me punë të shkurtër dhe pushime.')} ${t('Vetëm një herë në javë.')}`, to: '/ora-hiit?shtese=1' },
};

const paces = [{ value: 'same', label: t('Ritëm i njëjtë') }, { value: 'faster', label: t('1 shpejt, 3 lehtë') }] as const;

const minutesText = ({ minutes }: RestOffer) => `${minutes.join('–')}\u00a0min`;
const Picture = ({ figure, image }: Look) => (figure ? <ExerciseStill id={figure} /> : <span className="still"><img src={image} alt="" loading="lazy" /></span>);

/** Two or three things a member can do on a day without a workout. None of them has to be done. */
function RestDay({ offers, today, walk }: { offers: RestOffer[]; today: boolean; walk: ReturnType<typeof fasterWalk> }) {
  const [open, setOpen] = useState<RestOffer | null>(null);
  const [pace, setPace] = useState<'same' | 'faster'>('same');
  const look = open && looks[open.id];
  const mayBeFaster = open?.id === 'walk' && walk === 'yes';
  const faster = mayBeFaster && pace === 'faster';
  return (
    <div className="rest-day">
      <h3>{t('Nëse do, zgjidh një:')}</h3>
      <ul>
        {offers.map((offer) => {
          const { name, effort } = looks[offer.id];
          return (
            <li key={offer.id}>
              <button type="button" data-effort={effort} aria-haspopup="dialog" onClick={() => setOpen(offer)}>
                <Picture {...looks[offer.id]} />
                <span><b>{name}</b><small>{minutesText(offer)} · {efforts[effort].name}</small></span>
                <Icon name="next" />
              </button>
            </li>
          );
        })}
      </ul>
      {look && (
        <Sheet title={look.name} subtitle={<p className="muted">{minutesText(open)} · {efforts[look.effort].name}</p>} onClose={() => setOpen(null)}>
          <div className={open.id === 'walk' && walk !== 'no' ? 'rest-day__how rest-day__how--walk' : 'rest-day__how'} data-effort={look.effort}>
            <Picture {...look} />
            {mayBeFaster && <Choice label={t('Ritmi i ecjes')} hideLabel options={paces} value={pace} onChange={setPace} />}
            {faster ? <FasterWalk minutes={open.minutes[0]} today={today} /> : (
              <>
                <p><b>{efforts[look.effort].feel}</b></p>
                <p>{open.noSwim ? t('Zgjidh çfarë të pëlqen: ecje ose biçikletë.') : look.how}</p>
                {open.id === 'walk' && walk === 'rest' && <p>{t('Ecjen e fundit e bëre me minuta të shpejta. Këtë herë mbaje ritmin të njëjtë.')}</p>}
                {open.id === 'walk' && <WalkPace />}
              </>
            )}
            {look.to && (today ? <ClassLink to={look.to} /> : <p className="muted">{t('Ora hapet në ditën e saj.')}</p>)}
            <StopSigns />
          </div>
        </Sheet>
      )}
    </div>
  );
}

/** For the week view: the choices of one rest day. Days that are over have none. */
export const restChoices = (profile: Profile, health: SavedHealth | null, workouts: SavedWorkout[]) => (day: number, week: { days: number[]; workouts: WeekWorkout[] }) => {
  const today = todayIso();
  const now = weekdayOf(today);
  const offers = day < now ? [] : restOffers(day, week, profile, health, { today, workouts });
  const walk = fasterWalk(profile, health, { today, workouts }, addDays(weekStart(today), day));
  return offers.length > 0 && <RestDay key={day} offers={offers} today={day === now} walk={walk} />;
};
