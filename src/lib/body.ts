// The limits match the checks in the database.
const HEIGHT = { min: 100, max: 250 };
const WEIGHT = { min: 30, max: 350 };

/** Reads a typed number with an Albanian comma or a dot. */
function parseNumber(text: string): number | null {
  const typed = text.trim();
  return /^\d+([.,]\d+)?$/.test(typed) ? Number(typed.replace(',', '.')) : null;
}

const within = (value: number, { min, max }: { min: number; max: number }) => (value >= min && value <= max ? value : null);

/** Height in whole centimeters. Also accepts meters, such as 1,72. */
export function parseHeight(text: string): number | null {
  const value = parseNumber(text);
  return value === null ? null : within(Math.round(value < 3 ? value * 100 : value), HEIGHT);
}

/** Weight in kilograms with one decimal. */
export function parseWeight(text: string): number | null {
  const value = parseNumber(text);
  return value === null ? null : within(Math.round(value * 10) / 10, WEIGHT);
}
