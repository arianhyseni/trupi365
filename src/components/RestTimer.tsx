import { useEffect, useRef, useState } from 'react';
import { formatClock } from '../lib/training';
import { t } from '../i18n';

export interface Rest {
  /** A moment in time, so the rest keeps running while the phone is locked. */
  endsAt: number;
  seconds: number;
}

interface Props {
  rest: Rest;
  onChange: (rest: Rest | null) => void;
}

const secondsLeft = (rest: Rest) => Math.max(0, Math.ceil((rest.endsAt - Date.now()) / 1000));

/** Counts down between sets, at the bottom of the screen. */
export function RestTimer({ rest, onChange }: Props) {
  const [left, setLeft] = useState(() => secondsLeft(rest));
  const vibrated = useRef(left === 0);

  useEffect(() => {
    const update = () => {
      const now = secondsLeft(rest);
      setLeft(now);
      if (now > 0) vibrated.current = false;
      else if (!vibrated.current) {
        vibrated.current = true;
        // Not every phone has this. iPhones don't.
        navigator.vibrate?.([200, 100, 200]);
      }
    };
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [rest]);

  const add = (seconds: number) => {
    const next = Math.max(0, left + seconds);
    onChange(next ? { endsAt: Date.now() + next * 1000, seconds: Math.max(rest.seconds, next) } : null);
  };

  return (
    <div className="rest">
      <i style={{ scale: `${rest.seconds ? Math.min(1, left / rest.seconds) : 0} 1` }} />
      <div className="rest__time">
        <span role="status">{left ? t('Pushim') : t('Pushimi mbaroi')}</span>
        <output role="timer">{formatClock(left)}</output>
      </div>
      {left > 0 && (
        <>
          <button type="button" aria-label={t('Hiq 15 sekonda')} onClick={() => add(-15)}>−15</button>
          <button type="button" aria-label={t('Shto 15 sekonda')} onClick={() => add(15)}>+15</button>
        </>
      )}
      <button type="button" onClick={() => onChange(null)}>{left ? t('Kalo') : t('Mbyll')}</button>
    </div>
  );
}
