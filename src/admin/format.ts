import { formatDate, toIso } from '../lib/date';

/** The local day of a moment from the database, as dd/mm/yyyy. */
export function formatDay(moment: string): string {
  const date = new Date(moment);
  return formatDate(toIso(date.getFullYear(), date.getMonth(), date.getDate()));
}

export function formatMoment(moment: string): string {
  const date = new Date(moment);
  return `${formatDay(moment)}, ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
