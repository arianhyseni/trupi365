import { t } from '../i18n';

/** What the first page shows for an age. Colors and lettering are in styles.css, by `id`. */
export interface AgeLook {
  id: 'young' | 'busy' | 'steady' | 'strong';
  /** The first age of the group. */
  from: number;
  title: string;
  text: string;
}

export const MIN_AGE = 18;
export const MAX_AGE = 75;

// Draft texts, not yet checked by the trainer.
export const ageLooks: AgeLook[] = [
  { id: 'young', from: 18, title: t('Kërce. Tani.'), text: t('Zgjidh çfarë të pëlqen dhe nis sot.') },
  { id: 'busy', from: 25, title: t('Pak kohë mjafton.'), text: t('Stërvitje që hyn mes punës dhe jetës.') },
  { id: 'steady', from: 35, title: t('Shpinë e fortë.'), text: t('Ngadalë, me frymëmarrje dhe pa nxitim.') },
  { id: 'strong', from: 45, title: t('Fort në këmbë.'), text: t('Për të filluar mjafton një karrige.') },
];

export const lookForAge = (age: number): AgeLook => ageLooks.findLast((look) => age >= look.from) ?? ageLooks[0];
/** The age someone chose on the first page, from the address or the account. Null when they never moved the number. */
export function toAge(value: unknown): number | null {
  const age = typeof value === 'string' && value ? Number(value) : value;
  return typeof age === 'number' && Number.isInteger(age) && age >= MIN_AGE && age <= MAX_AGE ? age : null;
}
export const clampAge = (age: number): number => Math.max(MIN_AGE, Math.min(MAX_AGE, Math.round(age)));
