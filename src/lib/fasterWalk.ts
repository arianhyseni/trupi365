import { FASTER_WALK, activityOf } from '../data/activities';
import { workoutName } from '../data/plans';
import { t } from '../i18n';
import type { Segment } from './aerobics';
import { addDays } from './date';
import type { Training } from './progress';

// From NASM Essentials of Personal Fitness Training, 6th edition, pages 215 to 217. The trainer still has to check the numbers.

/** One fast minute, then three easy ones. */
export const FAST_MINUTES = 1;
export const EASY_MINUTES = 3;
/** The slow start and the slow finish, both inside the minutes of the walk. */
export const START_MINUTES = 5;
export const FINISH_MINUTES = 5;
/** The shortest and the longest walk that a rest day offers. */
const LIMITS = [15, 60] as const;

/** Whether the next walk may have faster minutes: not on the day of one or the day after, when it is a normal one. */
export const mayWalkFaster = ({ workouts }: Training, date: string): boolean =>
  !workouts.some((w) => w.performed_on >= addDays(date, -1) && w.performed_on <= date && w.exercises.some((e) => e.id === FASTER_WALK));

/** The minutes in the address of the page, or null when no rest day offers such a walk. */
export function walkMinutes(text: string | null): number | null {
  const minutes = Number(text);
  return minutes % 5 === 0 && minutes >= LIMITS[0] && minutes <= LIMITS[1] ? minutes : null;
}

/** How many fast minutes fit. What is left over makes the slow start longer. */
export const fastTimes = (minutes: number) => Math.floor((minutes - START_MINUTES - FINISH_MINUTES + EASY_MINUTES) / (FAST_MINUTES + EASY_MINUTES));

/** The walk from start to end, exactly as long as the minutes say. */
export function walkTimeline(minutes: number): Segment[] {
  const times = fastTimes(minutes);
  const start = minutes - FINISH_MINUTES - times * FAST_MINUTES - (times - 1) * EASY_MINUTES;
  const piece = (part: Segment['part'], name: string, how: string, long: number, countdown?: true): Segment => ({ part, kind: 'step', id: activityOf(FASTER_WALK)!.like, name, how, seconds: long * 60, ...(countdown && { countdown }) });
  const segments = [piece('warmUp', t('Nis ngadalë'), t('Ec lirshëm. Trupi ngrohet pak nga pak.'), start, true)];
  for (let i = 1; i <= times; i++) {
    segments.push({ ...piece('intervals', t('Ec shpejt'), t('Hapa më të shpejtë, pa vrapuar. Fol me fjali të shkurtra.'), FAST_MINUTES), pace: 'fast', note: t('Minuta e shpejtë {number} nga {times}', { number: i, times }) });
    if (i < times) segments.push(piece('intervals', t('Ec lehtë'), t('Ngadalëso derisa të flasësh pa vështirësi.'), EASY_MINUTES, true));
  }
  segments.push(piece('coolDown', t('Mbaro ngadalë'), t('Ngadalëso pak nga pak, derisa të qetësohet frymëmarrja.'), FINISH_MINUTES));
  return segments;
}

export const fasterWalkName = () => workoutName(activityOf(FASTER_WALK)!.name);
