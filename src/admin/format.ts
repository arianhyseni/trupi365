import { addDays, formatDate, todayIso, toIso } from '../lib/date';
import { t } from '../i18n';
import type { Announcement } from './data';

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
  if (days <= 0) return t('sot');
  return days === 1 ? t('dje') : t('para {days} ditësh', { days });
}

export const exerciseCount = (n: number) => (n === 1 ? t('1 ushtrim') : t('{n} ushtrime', { n }));
export const textCount = (n: number) => (n === 1 ? t('1 tekst') : t('{n} tekste', { n }));

/** Whether a day is one of the last seven. */
export const isRecent = (iso: string) => iso > addDays(todayIso(), -7);

/** The hour for today, the day for everything before. */
export const formatShort = (moment: string) => (dayOf(moment) === todayIso() ? formatMoment(moment).slice(-5) : formatDay(moment).slice(0, 5));

/** Whether members see the announcement on this day. */
export const isShown = (saved: Announcement | null, today: string): boolean => saved !== null && saved.active && saved.text.trim() !== '' && (saved.ends_on === null || saved.ends_on >= today);
