import { useEffect, useState } from 'react';

export interface Rest {
  /** A moment in time, so the rest keeps running while the phone is locked. */
  endsAt: number;
  seconds: number;
}

const secondsLeft = (rest: Rest | null) => (rest ? Math.max(0, Math.ceil((rest.endsAt - Date.now()) / 1000)) : 0);

/** Counts down between sets. Returns the seconds left, zero when nobody rests. */
export function useRest(rest: Rest | null, onChange: (rest: Rest | null) => void) {
  const [, count] = useState(0);
  const left = secondsLeft(rest);

  useEffect(() => {
    if (!rest) return;
    if (!secondsLeft(rest)) return onChange(null);
    const timer = setInterval(() => {
      count((n) => n + 1);
      if (secondsLeft(rest)) return;
      clearInterval(timer);
      // Not every phone has this. iPhones don't.
      navigator.vibrate?.([200, 100, 200]);
      onChange(null);
    }, 250);
    return () => clearInterval(timer);
  }, [rest]);

  const add = (seconds: number) => {
    if (!rest) return;
    const next = Math.max(0, left + seconds);
    onChange(next ? { endsAt: Date.now() + next * 1000, seconds: Math.max(rest.seconds, next) } : null);
  };
  return { left, add };
}
