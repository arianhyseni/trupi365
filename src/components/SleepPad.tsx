import { useSleep } from '../account/sleep';
import moon from '../assets/objects/moon.webp';
import { todayIso } from '../lib/date';
import { lengthText, sleepWeek } from '../lib/sleep';
import { t } from '../i18n';
import { PicLink } from './Pic';

export const Moon = () => <svg className="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" /></svg>;

/** Last night on "Java ime", with a dot while it isn't noted. Without an answer from the database it still leads to the page. */
export function SleepPad() {
  const { sleep } = useSleep();
  const [today] = sleepWeek(sleep?.notes ?? [], todayIso()).slice(-1);
  const ask = sleep !== null && !today.night;
  return (
    <PicLink
      colors="sleep" image={moon} size={300} waiting={ask}
      label={ask ? t('E pashënuar') : t('Gjumi')} title={today.night ? lengthText(today.slept) : t('Si fjete mbrëmë?')}
      to="/gjumi" state={ask ? { note: true } : undefined}
    />
  );
}
