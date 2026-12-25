import { expect, it } from 'vitest';
import { parseHeight, parseWeight } from './body';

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
