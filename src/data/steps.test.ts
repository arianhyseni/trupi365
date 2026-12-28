import { expect, it } from 'vitest';
import { exerciseDetails } from './exerciseDetails';
import { library } from './library';
import { steps as english } from './steps/en';
import { steps as albanian } from './steps/sq';

it('explains every exercise of the library in both languages', () => {
  const missing = library.filter((e) => !exerciseDetails[e.slug] && !(albanian[e.id]?.length === 3 && english[e.id]?.length === 3));
  expect(missing.map((e) => e.id)).toEqual([]);
});

it('has no steps for an exercise that is not in the library', () => {
  const ids = new Set(library.map((e) => e.id));
  expect([...Object.keys(albanian), ...Object.keys(english)].filter((id) => !ids.has(id))).toEqual([]);
});

it('has no Albanian letters in the English steps', () => {
  expect(Object.values(english).flat().filter((text) => /[ëç]/i.test(text))).toEqual([]);
});
