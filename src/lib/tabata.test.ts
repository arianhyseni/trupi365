import { expect, it } from 'vitest';
import { soundsBetween } from './beat';
import { CLASSIC, readTabata, tabataSeconds, tabataTimeline } from './tabata';

const sum = (list: { seconds: number }[]) => list.reduce((all, s) => all + s.seconds, 0);

it('runs the classic Tabata: 8 rounds, no rest after the last', () => {
  const [ready, ...rest] = tabataTimeline(CLASSIC);
  const end = rest.pop()!;
  expect(ready.seconds).toBe(10);
  expect(rest.map((s) => s.seconds)).toEqual([20, 10, 20, 10, 20, 10, 20, 10, 20, 10, 20, 10, 20, 10, 20]);
  expect(sum(rest)).toBe(tabataSeconds(CLASSIC));
  expect(end.part).toBe('coolDown');
});

it('puts the long rest between sets, and shows the round that comes next', () => {
  const choice = { work: 30, rest: 15, rounds: 2, sets: 3, setRest: 90 };
  const pieces = tabataTimeline(choice).slice(1, -1);
  expect(pieces.map((s) => s.seconds)).toEqual([30, 15, 30, 90, 30, 15, 30, 90, 30, 15, 30]);
  expect(pieces[3].combination).toEqual({ number: 1, at: 0 });
  expect(sum(pieces)).toBe(tabataSeconds(choice));
});

it('counts down before every change and sounds at the end', () => {
  const pieces = tabataTimeline(CLASSIC);
  const sounds = soundsBetween(pieces, 0, sum(pieces)).map((s) => s.accent);
  expect(sounds.filter((s) => s === 'signal')).toHaveLength(pieces.length);
  expect(sounds.filter((s) => s === 'countdown')).toHaveLength(3 * (pieces.length - 1));
  expect(sounds.at(-1)).toBe('signal');
});

it('keeps a saved choice and ignores what it cannot use', () => {
  const choice = { work: 40, rest: 20, rounds: 6, sets: 2, setRest: 90 };
  expect(readTabata(JSON.stringify(choice))).toEqual(choice);
  expect(readTabata('{"work":7,"rest":-5,"rounds":"8","sets":99}')).toEqual(CLASSIC);
  for (const bad of [null, 'null', '{', '3']) expect(readTabata(bad)).toEqual(CLASSIC);
});
