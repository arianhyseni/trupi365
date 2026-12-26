import type { Profile } from '../account/options';
import { formatNumber } from './text';
import { t } from '../i18n';

// The limits match the checks in the database.
const HEIGHT = { min: 100, max: 250 };
const WEIGHT = { min: 30, max: 350 };

export const WEIGHT_PROBLEM = t('Shkruaje peshën në kilogramë, për shembull 68,5.');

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

/** Height and weight as typed. */
export interface BodyText {
  height: string;
  weight: string;
}

export type Body = Pick<Profile, 'sex' | 'height_cm' | 'weight_kg'>;

export const bodyText = (body: Pick<Body, 'height_cm' | 'weight_kg'> | null): BodyText => ({
  height: body?.height_cm?.toString() ?? '',
  weight: body?.weight_kg == null ? '' : formatNumber(body.weight_kg),
});

/** Reads the answers about the body, or says what is wrong. Height and weight can be empty. */
export function readBody(sex: Body['sex'] | null, { height, weight }: BodyText): Body | { problem: string } {
  if (!sex) return { problem: t('Zgjidh gjininë.') };
  const height_cm = parseHeight(height);
  const weight_kg = parseWeight(weight);
  if (height.trim() && height_cm === null) return { problem: t('Shkruaje gjatësinë në centimetra, për shembull 172.') };
  if (weight.trim() && weight_kg === null) return { problem: WEIGHT_PROBLEM };
  return { sex, height_cm, weight_kg };
}

export const BIRTH_YEAR_PROBLEM = t('Shkruaje vitin e lindjes me katër shifra, për shembull 1990. Trupi365 është për 18 vjeç e lart.');

/** An age fits two birth years. The likelier one, by how much of the year had passed when the age was chosen, comes first. */
export function birthYearsFor(age: number, on: Date): [likely: number, other: number] {
  const year = on.getFullYear() - age;
  return on.getMonth() >= 6 ? [year, year - 1] : [year - 1, year];
}

/** Members are at least 18. The limits also catch typing mistakes. */
export function readBirthYear(text: string, thisYear = new Date().getFullYear()): number | null {
  const year = parseNumber(text);
  return year === null || !Number.isInteger(year) ? null : within(year, { min: thisYear - 100, max: thisYear - 18 });
}
