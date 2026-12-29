import { expect, it } from 'vitest';
import { figures } from './figures';
import { landings } from './landing';
import { moreExercises } from './moreExercises';

/** Small, quick jumps without a real landing. */
const without = ['jumpingJack', 'jumpRope'];

it('decides for every jump whether it shows how to land', () => {
  const jumps = Object.entries(moreExercises).filter(([, { english }]) => /\bjump/i.test(english)).map(([id]) => id);
  expect(jumps.filter((id) => !landings.includes(id) && !without.includes(id))).toEqual([]);
  expect(landings.filter((id) => !figures[id]?.lands)).toEqual([]);
});
