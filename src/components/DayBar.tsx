import { useEffect, useRef, useState, type CSSProperties } from 'react';
import bar from '../assets/bar/bar.webp';
import plate from '../assets/bar/plate.webp';
import small from '../assets/bar/small.webp';
import { shortWeekdays, weekdays } from '../data/plans';
import { t } from '../i18n';

const FEWEST = 2;
const MOST = 6;

/** The week as a loaded bar: press a day and its plate goes on or off. */
export function DayBar() {
  const [days, setDays] = useState<readonly number[]>([0, 2, 4]);
  const [refused, setRefused] = useState(false);
  // The plates go on one by one when the bar comes into view.
  const [seen, setSeen] = useState(false);
  const [touched, setTouched] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setSeen(true);
      watch.disconnect();
    }, { threshold: 0.5 });
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const toggle = (day: number) => {
    setTouched(true);
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day];
    const allowed = next.length >= FEWEST && next.length <= MOST;
    setRefused(!allowed);
    if (allowed) setDays(next);
  };

  return (
    <div className="day-bar" ref={box} data-seen={seen}>
      <h2>{t('Cilat ditë ke?')}</h2>
      <div className="day-bar__stage" role="group" aria-label={t('Cilat ditë ke?')}>
        <img className="day-bar__bar" src={bar} alt="" width="864" height="240" loading="lazy" />
        {weekdays.map((name, i) => (
          <button key={name} type="button" aria-label={name} aria-pressed={days.includes(i)} style={{ '--i': i, '--wait': touched ? '0s' : `${i * 0.11}s` } as CSSProperties} onClick={() => toggle(i)}>
            <img src={small} alt="" width="304" height="384" loading="lazy" />
            <img src={plate} alt="" width="304" height="384" loading="lazy" />
            <span>{shortWeekdays[i]}</span>
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {refused ? t('Zgjidh 2 deri në 6 ditë.') : t('{days} ditë stërvitje, {rest} pushim', { days: days.length, rest: 7 - days.length })}
      </p>
    </div>
  );
}
