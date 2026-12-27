import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { askTours, isTourDue, placeBalloon, tourSeen, type Box, type Place } from './help';

const phone = { width: 390, height: 760 };
const balloon = { width: 320, height: 180 };

beforeEach(() => {
  const saved = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => saved.set(key, value) });
});
afterEach(() => vi.unstubAllGlobals());

it('shows a tour once, and only to members without a workout', () => {
  expect(isTourDue('a', 'week', true)).toBe(true);
  expect(isTourDue('a', 'week', false)).toBe(false);
  tourSeen('a', 'week');
  expect(isTourDue('a', 'week', true)).toBe(false);
  expect(isTourDue('a', 'workout', true)).toBe(true);
  expect(isTourDue('b', 'week', true)).toBe(true);
});

it('shows every tour again to anyone who asks for help', () => {
  tourSeen('a', 'week');
  askTours('a');
  for (const tour of ['week', 'workout', 'class'] as const) expect(isTourDue('a', tour, false)).toBe(true);
  tourSeen('a', 'workout');
  expect(isTourDue('a', 'workout', false)).toBe(false);
});

const seen = (place: Place, target: Box, screen = phone) => {
  expect(place.x).toBeGreaterThanOrEqual(0);
  expect(place.x + balloon.width).toBeLessThanOrEqual(screen.width);
  expect(place.y).toBeGreaterThanOrEqual(place.scroll);
  expect(place.y + balloon.height).toBeLessThanOrEqual(place.scroll + screen.height);
  if (place.side === 'below') expect(place.y).toBeGreaterThan(target.y + target.height);
  if (place.side === 'above') expect(place.y + balloon.height).toBeLessThan(target.y);
};

it('puts the balloon below its target, and above it at the end of the page', () => {
  const top = { x: 300, y: 10, width: 60, height: 50 };
  const below = placeBalloon(top, balloon, phone, 2000);
  expect(below).toMatchObject({ side: 'below', scroll: 0 });
  // The tail still points at a target near the edge.
  expect(below.x + below.tail).toBeCloseTo(330, -1);
  seen(below, top);
  const last = { x: 20, y: 1900, width: 350, height: 90 };
  const above = placeBalloon(last, balloon, phone, 2000);
  expect(above.side).toBe('above');
  seen(above, last);
});

it('stands beside a tall target on a laptop, and over its end on a phone', () => {
  const laptop = { width: 1366, height: 625 };
  const body = { x: 700, y: 200, width: 280, height: 600 };
  const beside = placeBalloon(body, balloon, laptop, 1600);
  expect(beside.side).toBe('right');
  seen(beside, body, laptop);
  const wide = { x: 20, y: 700, width: 350, height: 600 };
  const inside = placeBalloon(wide, balloon, phone, 2400);
  expect(inside.side).toBe('inside');
  seen(inside, wide);
});
