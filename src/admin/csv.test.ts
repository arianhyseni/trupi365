import { expect, it } from 'vitest';
import { membersCsv } from './csv';
import type { MemberRow } from './data';

it('writes members for a spreadsheet, without letting a name become a formula', () => {
  const member: MemberRow = {
    id: '1', email: 'ana@example.com', created_at: '2026-12-24T12:00:00Z', first_name: '=1+1 "Ana"', sport: 'aerobics',
    role: null, blocked: false, last_workout: '2026-12-23', workouts: 4,
  };
  expect(membersCsv([member]).split('\r\n')[1])
    .toBe(`"'=1+1 ""Ana""";"ana@example.com";"Aerobi";"24/12/2026";"4";"23/12/2026";"Jo"`);
});
