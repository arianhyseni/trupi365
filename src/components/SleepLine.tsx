import { Link } from 'react-router';
import { useSleep } from '../account/sleep';
import { todayIso } from '../lib/date';
import { lengthText, sleepWeek } from '../lib/sleep';
import { t } from '../i18n';

export const Moon = () => <svg className="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.500Z" /></svg>;

/** Last night on "Java ime". Without an answer from the database it still leads to the page. */
export function SleepLine() {
  const { sleep } = useSleep();
  const [today] = sleepWeek(sleep?.notes ?? [], todayIso()).slice(-1);
  const ask = sleep !== null && !today.night;
  return (
    <div className="sleep-line">
      <Moon />
      <p>
        <b>{today.night ? t('Mbrëmë fjete {length}', { length: lengthText(today.slept) }) : ask ? t('Si fjete mbrëmë?') : t('Gjumi')}</b>
        <small>{ask ? t('Shëno gjumin e natës') : t('Gjumi yt i javës')}</small>
      </p>
      <Link className="button button--quiet" to="/gjumi" state={ask ? { note: true } : undefined}>{ask ? t('Shëno') : t('Hape')}</Link>
    </div>
  );
}
