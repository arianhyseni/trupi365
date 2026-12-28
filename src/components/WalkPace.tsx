import type { CSSProperties } from 'react';
import { fastTimes, walkTimeline } from '../lib/fasterWalk';
import { t } from '../i18n';
import { ClassLink } from './ClassLink';

/** How a fast walk goes: easy first, faster little by little, and slower at the end. */
export const WalkPace = () => (
  <ol className="walk-pace">
    <li>{t('Nis me hap të lehtë')}</li>
    <li>{t('Shpejto pak nga pak')}</li>
    <li>{t('Në fund ngadalëso')}</li>
  </ol>
);

/** The same walk with faster minutes: each piece as wide as it is long, and the fast ones higher. */
export const FasterWalk = ({ minutes, today }: { minutes: number; today: boolean }) => (
  <>
    <div className="walk-minutes" aria-hidden="true">
      {walkTimeline(minutes).map(({ part, pace, seconds }, i) => <i key={i} data-pace={pace ?? part} style={{ '--long': seconds } as CSSProperties} />)}
    </div>
    <p><b>{t('Nis ngadalë, ec {times} herë nga 1 minutë shpejt dhe mbaro ngadalë.', { times: fastTimes(minutes) })}</b> {t('Mes tyre ec 3 minuta lehtë.')}</p>
    <p>{t('Zgjidhe vetëm nëse ecën pa vështirësi 30 minuta, dy deri tri herë në javë.')}</p>
    {today ? <ClassLink to={`/ecja?minuta=${minutes}`} label={t('Fillo ecjen')} /> : <p className="muted">{t('Ecja hapet në ditën e saj.')}</p>}
  </>
);

/** A training day with a walk instead of a workout. */
export const WalkDay = ({ minutes }: { minutes: number }) => (
  <>
    <p>{t('Ec shpejt {minutes} minuta.', { minutes })}</p>
    <WalkPace />
  </>
);
