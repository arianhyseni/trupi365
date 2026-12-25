import { labelOf, sports } from '../account/options';
import { formatDate } from '../lib/date';
import type { MemberRow } from './data';
import { formatDay } from './format';

/** Members type their own names, and a spreadsheet would run a name that starts like a formula. */
function cell(value: string | number): string {
  const text = String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** Semicolons, because Excel with Albanian settings reads the comma as a decimal mark. */
export function membersCsv(members: MemberRow[]): string {
  const rows = members.map((m) => [
    m.first_name ?? '', m.email ?? '', m.sport ? labelOf(sports, m.sport) : '', formatDay(m.created_at),
    m.workouts, m.last_workout ? formatDate(m.last_workout) : '', m.blocked ? 'Po' : 'Jo',
  ]);
  return [['Emri', 'Email', 'Sporti', 'Regjistruar', 'Stërvitje', 'Stërvitja e fundit', 'I bllokuar'], ...rows]
    .map((row) => row.map(cell).join(';')).join('\r\n');
}

export function download(name: string, csv: string) {
  // The mark at the start tells Excel that the file has ë and ç.
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
