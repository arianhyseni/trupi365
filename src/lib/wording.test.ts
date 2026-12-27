import { expect, it } from 'vitest';
import { en } from '../i18n/en';
import { formsOf, keepsMarks, replaceWords } from './wording';

const replaceWord = (text: string, word: string, next: string) => replaceWords(text, new Map([[word, next]]));

it('replaces whole words only, and keeps capital letters', () => {
  expect(replaceWord('Gjuri lart. Mbaje gjurin, gjuri drejt.', 'gjuri', 'gjuni')).toBe('Gjuni lart. Mbaje gjurin, gjuni drejt.');
  expect(replaceWord('Hapi i parë, hapi i dytë', 'hapi', 'çapi')).toBe('Çapi i parë, çapi i dytë');
  expect(replaceWord('Ulu për 3 sekonda', 'për 3', 'rreth 3')).toBe('Ulu rreth 3 sekonda');
  expect(replaceWord('Çoje këmbën', 'oje', 'x')).toBe('Çoje këmbën');
  expect(replaceWord('A (B)', '(b)', 'c $& d')).toBe('A c $& d');
  expect(replaceWord('Tërheqje', 'terheqje', 'x')).toBe('Tërheqje');
  expect(replaceWord('Tërheqje', '  ', 'x')).toBe('Tërheqje');
});

it('changes all forms of a word at once', () => {
  const forms = new Map([['aparat', 'pajisje'], ['aparati', 'pajisja'], ['pajisje', 'mjet'], ['pesha', 'gira'], ['pesha dore', 'gira dore']]);
  expect(replaceWords('Aparati Smith, në aparat. Pajisje, pesha dore, pesha.', forms)).toBe('Pajisja Smith, në pajisje. Mjet, gira dore, gira.');
});

it('finds the forms of a word', () => {
  const forms = (texts: string[], word: string) => formsOf(texts, word).map(({ form, count }) => `${form} ${count}`);
  const texts = ['Aparati Smith', 'Në aparat, me aparatin', 'Ule aparatin. Aparatin!', 'Aparateve', 'Aparaturë e re', '{aparat} <b>aparat</b>'];
  for (const word of ['aparat', 'Aparati', 'aparatin', 'aparatet', 'aparateve']) expect(forms(texts, word), word).toEqual(['aparat 2', 'aparatin 2', 'aparateve 1', 'aparati 1', 'aparaturë 1']);
  expect(forms(['Tërheqje', 'tërheqja', 'tërheq'], 'terheqje')).toEqual(['tërheqja 1', 'tërheqje 1']);
  expect(forms(['Pesha dore', 'me peshën dore', 'pesha, dore', 'pesha'], 'pesha dore')).toEqual(['pesha dore 1', 'peshën dore 1']);
  expect(forms(['a b'], ' ')).toEqual([]);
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
