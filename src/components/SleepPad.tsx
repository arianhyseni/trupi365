import { useSleep } from '../account/sleep';
import { todayIso } from '../lib/date';
import { lengthText, sleepWeek } from '../lib/sleep';
import { t } from '../i18n';
import { PadLink, padIcons } from './Pad';

export const Moon = () => <svg className="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" /></svg>;

/** Last night on "Java ime", with a dot while it isn't noted. Without an answer from the database it still leads to the page. */
export function SleepPad() {
  const { sleep } = useSleep();
  const [today] = sleepWeek(sleep?.notes ?? [], todayIso()).slice(-1);
  const ask = sleep !== null && !today.night;
  return (
    <PadLink
      label={today.night ? lengthText(today.slept) : t('Gjumi')} icon={padIcons.moon} waiting={ask}
      aria-label={today.night ? t('Mbrëmë fjete {length}', { length: lengthText(today.slept) }) : ask ? t('Si fjete mbrëmë?') : undefined}
      to="/gjumi" state={ask ? { note: true } : undefined}
    />
  );
}
