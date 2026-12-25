import { expect, it } from 'vitest';
import { birthYearsFor, readBirthYear, bodyText, parseHeight, parseWeight, readBody } from './body';

it('reads height in centimeters or meters', () => {
  for (const text of ['172', ' 172 ', '1,72', '1.72']) expect(parseHeight(text)).toBe(172);
  for (const text of ['', '17', '1720', '-172', '1,72 m', 'gjatë']) expect(parseHeight(text)).toBeNull();
});

it('reads weight with one decimal', () => {
  expect(parseWeight('68')).toBe(68);
  expect(parseWeight('68,5')).toBe(68.5);
  expect(parseWeight('68.46')).toBe(68.5);
  for (const text of ['', '6', '685', '-68', '68 kg']) expect(parseWeight(text)).toBeNull();
});

it('reads the whole form, with height and weight optional', () => {
  expect(readBody('f', { height: '172', weight: '68,5' })).toEqual({ sex: 'f', height_cm: 172, weight_kg: 68.5 });
  expect(readBody('m', { height: ' ', weight: '' })).toEqual({ sex: 'm', height_cm: null, weight_kg: null });
  expect(readBody(null, { height: '', weight: '' })).toHaveProperty('problem');
  expect(readBody('f', { height: '17', weight: '' })).toHaveProperty('problem');
  expect(readBody('f', { height: '', weight: '685' })).toHaveProperty('problem');
});

it('shows saved answers the way they are typed', () => {
  expect(bodyText({ height_cm: 172, weight_kg: 68.5 })).toEqual({ height: '172', weight: '68,5' });
  expect(bodyText(null)).toEqual({ height: '', weight: '' });
});

it('gives the likelier birth year for an age first', () => {
  expect(birthYearsFor(24, new Date(2026, 11, 25))).toEqual([2002, 2001]);
  expect(birthYearsFor(24, new Date(2027, 0, 10))).toEqual([2002, 2003]);
  // The youngest members stay old enough either way.
  for (const month of [0, 11]) for (const year of birthYearsFor(18, new Date(2026, month, 1))) expect(readBirthYear(String(year), 2026)).toBe(year);
});
