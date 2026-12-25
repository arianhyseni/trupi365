import { expect, it } from 'vitest';
import { bodyText, parseHeight, parseWeight, readBody } from './body';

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
