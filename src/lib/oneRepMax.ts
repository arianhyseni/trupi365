/** Epley estimate in kg, or null when the input is outside 1 to 500 kg or 1 to 12 reps. */
export function oneRepMax(kg: number, reps: number): number | null {
  if (!(kg >= 1 && kg <= 500) || !Number.isInteger(reps) || reps < 1 || reps > 12) return null;
  return reps === 1 ? kg : kg * (1 + reps / 30);
}

/** A percentage of the maximum, rounded to the nearest 2.5 kg. */
export function workingWeight(max: number, percent: number): number {
  return Math.round((max * percent) / 250) * 2.5;
}
