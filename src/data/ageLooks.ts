import { t } from '../i18n';

/** What the first page says to an age. */
export interface AgeText {
  /** The first age of the group. */
  from: number;
  title: string;
  text: string;
}

export const MIN_AGE = 18;
export const MAX_AGE = 75;

// Draft texts, not yet checked by the trainer.
export const ageTexts: AgeText[] = [
  { from: 18, title: t('Kërce. Tani.'), text: t('Zgjidh çfarë të pëlqen dhe nis sot.') },
  { from: 25, title: t('Pak kohë mjafton.'), text: t('Stërvitje që hyn mes punës dhe jetës.') },
  { from: 35, title: t('Shpinë e fortë.'), text: t('Ngadalë, me frymëmarrje dhe pa nxitim.') },
  { from: 45, title: t('Fort në këmbë.'), text: t('Për të filluar mjafton një karrige.') },
];

export const textForAge = (age: number): AgeText => ageTexts.findLast((text) => age >= text.from) ?? ageTexts[0];

/** The two looks of the first page: blue until 39, warm red from 40. Colors and lettering are in styles.css, the pictures of the numbers have the same ones. */
export const lookForAge = (age: number): 'blue' | 'red' => (age < 40 ? 'blue' : 'red');

/** The age someone chose on the first page, from the address or the account. Null when they never moved the number. */
export function toAge(value: unknown): number | null {
  const age = typeof value === 'string' && value ? Number(value) : value;
  return typeof age === 'number' && Number.isInteger(age) && age >= MIN_AGE && age <= MAX_AGE ? age : null;
}
export const clampAge = (age: number): number => Math.max(MIN_AGE, Math.min(MAX_AGE, Math.round(age)));
