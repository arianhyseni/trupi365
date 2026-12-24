import { describe, expect, it } from 'vitest';
import { addDays, addMonths, addSlashes, formatDate, parseDate, weekdayOf } from './date';

describe('dates', () => {
  it('shows day, month, year', () => expect(formatDate('2027-03-05')).toBe('05/03/2027'));
  it('reads day before month', () => {
    expect(parseDate('05/03/2027')).toBe('2027-03-05');
    expect(parseDate('5.3.2027')).toBe('2027-03-05');
  });
  it('rejects dates that do not exist', () => {
    for (const text of ['31/02/2027', '12/24/2026', '29/02/2027', '24/12', '24/12/0026', '']) expect(parseDate(text)).toBeNull();
    expect(parseDate('29/02/2028')).toBe('2028-02-29');
  });
  it('adds slashes while typing', () => {
    expect(['2', '24', '241', '2412', '24122026'].map(addSlashes)).toEqual(['2', '24', '24/1', '24/12', '24/12/2026']);
    expect(addSlashes('1/2/2027')).toBe('01/02/2027');
  });
  it('starts the week on Monday', () => {
    expect(weekdayOf('2026-12-21')).toBe(0);
    expect(weekdayOf('2026-12-27')).toBe(6);
  });
  it('moves over month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2026-12-24', 1)).toBe('2027-01-24');
    expect(addMonths('2027-01-15', -1)).toBe('2026-12-15');
  });
});
