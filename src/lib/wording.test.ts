import { expect, it } from 'vitest';
import { en } from '../i18n/en';
import { hasWord, keepsMarks, replaceWord } from './wording';

it('replaces whole words only, and keeps capital letters', () => {
  expect(replaceWord('Gjuri lart. Mbaje gjurin, gjuri drejt.', 'gjuri', 'gjuni')).toBe('Gjuni lart. Mbaje gjurin, gjuni drejt.');
  expect(replaceWord('Hapi i parë, hapi i dytë', 'Hapi', 'Çapi')).toBe('Çapi i parë, çapi i dytë');
  expect(replaceWord('Ulu për 3 sekonda', 'për 3', 'rreth 3')).toBe('Ulu rreth 3 sekonda');
  expect(replaceWord('Çoje këmbën', 'oje', 'x')).toBe('Çoje këmbën');
  expect(replaceWord('A (B)', '(b)', 'c $& d')).toBe('A c $& d');
  expect(hasWord('Tërheqje', 'terheqje')).toBe(false);
  expect(hasWord('Tërheqje', '  ')).toBe(false);
});

it('leaves values and links alone', () => {
  expect(replaceWord('<a>name</a> {name} dhe {name:name|names}', 'name', 'emri')).toBe('<a>emri</a> {name} dhe {name:name|names}');
  expect(keepsMarks('<b>{count}</b> ushtrime', 'Ushtrime: <b>{count}</b>')).toBe(true);
  expect(keepsMarks('{n:hap|hapa}', '{n:çap|çapa}')).toBe(true);
  for (const broken of ['<b>{cont}</b>', '{count} ushtrime', '<b>{count}<b>', '<b>{count}</b> {', '</b>{count}<b>', '<b>{count}</b> 3 < 4'])
    expect(keepsMarks('<b>{count}</b> ushtrime', broken), broken).toBe(false);
});

it('accepts every text of the site as it is', () => {
  expect(Object.keys(en).filter((text) => !keepsMarks(text, text))).toEqual([]);
});
