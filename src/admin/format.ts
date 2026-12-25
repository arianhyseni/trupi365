import { formatDate, todayIso, toIso } from '../lib/date';

/** The local day of a moment from the database, as yyyy-mm-dd. */
export function dayOf(moment: string): string {
  const date = new Date(moment);
  return toIso(date.getFullYear(), date.getMonth(), date.getDate());
}

export const formatDay = (moment: string): string => formatDate(dayOf(moment));

export function formatMoment(moment: string): string {
  const date = new Date(moment);
  return `${formatDay(moment)}, ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** How long ago a day was, in words. */
export function daysAgo(iso: string): string {
  const days = Math.round((Date.parse(todayIso()) - Date.parse(iso)) / 86_400_000);
  if (days <= 0) return 'sot';
  return days === 1 ? 'dje' : `para ${days} ditësh`;
}

export const exerciseCount = (n: number) => `${n} ${n === 1 ? 'ushtrim' : 'ushtrime'}`;
