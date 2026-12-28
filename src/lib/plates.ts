import type { Unit } from './units';

/** Bars that gyms have, the usual one first. */
export const bars: Record<Unit, number[]> = { kg: [20, 15, 10], lb: [45, 35, 25] };
export const plates: Record<Unit, number[]> = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] };

/** The plates for each side of the bar, the heaviest first. `left` is what no plate can make. Null when the bar alone is heavier. */
export function platesFor(weight: number, bar: number, unit: Unit): { side: number[]; left: number } | null {
  if (weight < bar) return null;
  let left = (weight - bar) / 2;
  const side: number[] = [];
  for (const plate of plates[unit]) {
    for (; left >= plate; left -= plate) side.push(plate);
  }
  return { side, left: left * 2 };
}
