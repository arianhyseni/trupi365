import { t } from '../i18n';

/** Dates are stored as yyyy-mm-dd and always shown as dd/mm/yyyy. */

export const monthNames = [
  t('Janar'), t('Shkurt'), t('Mars'), t('Prill'), t('Maj'), t('Qershor'), t('Korrik'), t('Gusht'), t('Shtator'), t('Tetor'), t('Nëntor'), t('Dhjetor'),
];

const pad = (value: number) => String(value).padStart(2, '0');

/** Month counts from 0. Days and months outside the calendar roll over, as in `Date`. */
export const toIso = (year: number, month: number, day: number) => {
  const date = new Date(Date.UTC(year, month, day));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};

export const partsOf = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month: month - 1, day };
};

export const todayIso = () => {
  const now = new Date();
  return toIso(now.getFullYear(), now.getMonth(), now.getDate());
};

export const addDays = (iso: string, days: number) => {
  const { year, month, day } = partsOf(iso);
  return toIso(year, month, day + days);
};

/** Keeps the day where it can: one month after 31 January is the last day of February. */
export const addMonths = (iso: string, months: number) => {
  const { year, month, day } = partsOf(iso);
  const lastDay = partsOf(toIso(year, month + months + 1, 0)).day;
  return toIso(year, month + months, Math.min(day, lastDay));
};

/** 0 is Monday, 6 is Sunday. */
export const weekdayOf = (iso: string) => {
  const { year, month, day } = partsOf(iso);
  return (new Date(Date.UTC(year, month, day)).getUTCDay() + 6) % 7;
};

export const formatDate = (iso: string) => iso.split('-').reverse().join('/');

/** Reads dd/mm/yyyy, also with dots or dashes. Null when it is not a real date. */
export const parseDate = (text: string) => {
  const match = /^\s*(\d{1,2})[./-](\d{1,2})[./-](\d{4})\s*$/.exec(text);
  if (!match) return null;
  const [day, month, year] = match.slice(1).map(Number);
  const typed = `${match[3]}-${pad(month)}-${pad(day)}`;
  return year >= 1000 && toIso(year, month - 1, day) === typed ? typed : null;
};

/** Adds the slashes while someone types, so 24122026 becomes 24/12/2026 and 1/2/2027 becomes 01/02/2027. */
export const addSlashes = (text: string) => {
  const digits = text
    .replace(/\D+/g, '/')
    .replace(/^(\d)\//, '0$1/')
    .replace(/^(\d\d)\/(\d)\//, '$1/0$2/')
    .replace(/\D/g, '')
    .slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
};
