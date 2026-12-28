import { useState } from 'react';
import { t } from '../i18n';
import { DayChoice } from './DayChoice';

const FEWEST = 2;
const MOST = 6;

/** On the first page: press the days to train. The program below follows them. */
export function DayBar({ days, onChange }: { days: readonly number[]; onChange: (days: readonly number[]) => void }) {
  const [refused, setRefused] = useState(false);
  const toggle = (day: number) => {
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort();
    const allowed = next.length >= FEWEST && next.length <= MOST;
    setRefused(!allowed);
    if (allowed) onChange(next);
  };
  return (
    <div className="day-bar">
      <h2>{t('Cilat ditë ke?')}</h2>
      <DayChoice label={t('Cilat ditë ke?')} days={days} onPress={toggle} />
      <p aria-live="polite">
        {refused ? t('Zgjidh 2 deri në 6 ditë.') : t('{days} ditë stërvitje, {rest} pushim', { days: days.length, rest: 7 - days.length })}
      </p>
    </div>
  );
}
