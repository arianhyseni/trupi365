import { expect, it } from 'vitest';
import { positionAt, repSeconds } from '../lib/movement';
import { classFigures, figures } from './figures';
import { landings, landingSeconds } from './landing';
import { moreExercises } from './moreExercises';

/** Done without a stop between two jumps, or not landed on the feet alone. */
const without = ['jumpingJack', 'jumpRope'];

it('decides for every jump whether it stays in the landing', () => {
  const jumps = Object.entries(moreExercises).filter(([, { english }]) => /\bjump/i.test(english)).map(([id]) => id);
  expect(jumps.filter((id) => !(id in landings) && !without.includes(id))).toEqual([]);
});

it('keeps the figure still in the landing for the seconds that the words say', () => {
  for (const id of Object.keys(landings)) {
    const { tempo, landing } = figures[id]!;
    const step = 0.05;
    let still = 0;
    const depths = new Set<number>();
    for (let time = 0; time < repSeconds(tempo); time += step) {
      const { phase, depth } = positionAt(tempo, time);
      if (landing!.includes(phase)) { still += step; depths.add(depth); }
    }
    // One landing, or one at each end.
    expect(still / depths.size, id).toBeGreaterThanOrEqual(landingSeconds[0] - 0.1);
    expect(still / depths.size, id).toBeLessThanOrEqual(landingSeconds[1]);
  }
});

it('keeps the pace of jumps in a class', () => {
  for (const id of Object.keys(landings)) {
    expect(classFigures[id]!.landing).toBeUndefined();
    expect(repSeconds(classFigures[id]!.tempo), id).toBeLessThan(3);
  }
});
