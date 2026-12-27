import type { Segment } from './aerobics';
import { t } from '../i18n';

export interface Tabata {
  /** Seconds of work and of rest in each round. */
  work: number;
  rest: number;
  rounds: number;
  sets: number;
  /** Seconds between two sets. */
  setRest: number;
}

/** The original Tabata: 8 rounds of 20 seconds of work and 10 of rest. */
export const CLASSIC: Tabata = { work: 20, rest: 10, rounds: 8, sets: 1, setRest: 60 };

export const limits: Record<keyof Tabata, { min: number; max: number; step: number }> = {
  work: { min: 5, max: 90, step: 5 },
  rest: { min: 5, max: 90, step: 5 },
  rounds: { min: 1, max: 20, step: 1 },
  sets: { min: 1, max: 6, step: 1 },
  setRest: { min: 15, max: 180, step: 15 },
};

const READY_SECONDS = 10;
/** The last signal needs a moment to sound before the clock stops. */
const END_SECONDS = 2;

/** The whole timer, one piece after another. The last one only holds the final signal. */
export function tabataTimeline({ work, rest, rounds, sets, setRest }: Tabata): Segment[] {
  const pause = (seconds: number, number: number, at: number, name = t('Pushim')): Segment => ({ part: 'intervals', kind: 'rest', name, how: '', seconds, countdown: true, combination: { number, at } });
  const segments = [pause(READY_SECONDS, 0, 0, t('Përgatitu'))];
  for (let number = 0; number < sets; number++) for (let at = 0; at < rounds; at++) {
    segments.push({ part: 'intervals', kind: 'exercise', name: t('Punë'), how: '', seconds: work, countdown: true, combination: { number, at } });
    if (at < rounds - 1) segments.push(pause(rest, number, at));
    else if (number < sets - 1) segments.push(pause(setRest, number + 1, 0));
  }
  segments.push({ part: 'coolDown', kind: 'rest', name: t('Bravo, e mbarove'), how: '', seconds: END_SECONDS });
  return segments;
}

/** Seconds from the first work to the last, without the time to get ready. */
export const tabataSeconds = ({ work, rest, rounds, sets, setRest }: Tabata) => sets * (rounds * work + (rounds - 1) * rest) + (sets - 1) * setRest;

/** The saved choice, with the classic number wherever one is missing or can't be used. */
export function readTabata(saved: string | null): Tabata {
  let values: Partial<Record<keyof Tabata, unknown>> | null = null;
  try { values = JSON.parse(saved ?? 'null') as typeof values; } catch { /* Not ours, so the classic one. */ }
  const result = { ...CLASSIC };
  for (const key of Object.keys(limits) as (keyof Tabata)[]) {
    const value = values?.[key];
    const { min, max, step } = limits[key];
    if (typeof value === 'number' && value >= min && value <= max && value % step === 0) result[key] = value;
  }
  return result;
}
