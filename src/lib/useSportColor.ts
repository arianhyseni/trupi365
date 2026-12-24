import { useEffect } from 'react';
import type { Sport } from '../account/options';
import { sportLooks } from '../data/sportLooks';

/** Colors the whole site for a sport. Pages without a sport keep the last color. */
export function useSportColor(sport: Sport | null | undefined) {
  useEffect(() => {
    if (sport) document.documentElement.style.setProperty('--h', String(sportLooks[sport].hue));
  }, [sport]);
}
