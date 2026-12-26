import { useState } from 'react';
import { t } from '../i18n';
import { Bar } from './Bar';

const FEWEST = 2;
const MOST = 6;

/** On the first page: press a day and its plate goes on or off the bar. */
export function DayBar() {
  const [days, setDays] = useState<readonly number[]>([0, 2, 4]);
  const [refused, setRefused] = useState(false);
  const toggle = (day: number) => {
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day];
    const allowed = next.length >= FEWEST && next.length <= MOST;
    setRefused(!allowed);
    if (allowed) setDays(next);
  };
  return (
    <div className="day-bar">
      <h2>{t('Cilat ditë ke?')}</h2>
      <Bar label={t('Cilat ditë ke?')} loaded={days} pressed={(day) => days.includes(day)} onPress={toggle} />
      <p aria-live="polite">
        {refused ? t('Zgjidh 2 deri në 6 ditë.') : t('{days} ditë stërvitje, {rest} pushim', { days: days.length, rest: 7 - days.length })}
      </p>
    </div>
  );
}
