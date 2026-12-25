import { formatDate, parseDate, toIso } from '../lib/date';
import { t } from '../i18n';

/** The local day of a moment from the database, as dd/mm/yyyy. */
export function formatDay(moment: string): string {
  const date = new Date(moment);
  return formatDate(toIso(date.getFullYear(), date.getMonth(), date.getDate()));
}

export function formatMoment(moment: string): string {
  const date = new Date(moment);
  return `${formatDay(moment)}, ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** Reads a week from the address, as yyyy-mm-dd. Null when it is not a real date. */
export const weekOf = (text: string | null): string | null => (text && /^\d{4}-\d\d-\d\d$/.test(text) ? parseDate(formatDate(text)) : null);

export const exerciseCount = (n: number) => (n === 1 ? t('1 ushtrim') : t('{n} ushtrime', { n }));
