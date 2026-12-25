import { t } from '../i18n';

/** What the first page shows for an age. Colors and lettering are in styles.css, by `id`. */
export interface AgeLook {
  id: 'young' | 'busy' | 'steady' | 'strong';
  /** The first age of the group. */
  from: number;
  title: string;
  text: string;
  /** Key in figures.ts, and its name for people who can't see the figure. */
  exercise: string;
  exerciseName: string;
}

export const MIN_AGE = 18;
export const MAX_AGE = 75;

// Draft texts and exercises, not yet checked by the trainer.
export const ageLooks: AgeLook[] = [
  { id: 'young', from: 18, title: t('Kërce. Tani.'), text: t('Zgjidh çfarë të pëlqen dhe nis sot.'), exercise: 'starJump', exerciseName: t('Kërcim yll') },
  { id: 'busy', from: 25, title: t('Pak kohë? Mjafton.'), text: t('Stërvitje që hyn mes punës dhe gjithçkaje tjetër.'), exercise: 'lunge', exerciseName: t('Hap prapa') },
  { id: 'steady', from: 35, title: t('Shpina të falënderon.'), text: t('Ngadalë, me frymëmarrje dhe pa nxitim.'), exercise: 'birdDog', exerciseName: t('Krah e këmbë të kundërta') },
  { id: 'strong', from: 45, title: t('Fort në këmbë.'), text: t('Për të filluar mjafton një karrige.'), exercise: 'chairSquat', exerciseName: t('Ulje deri te karrigia') },
];

export const lookForAge = (age: number): AgeLook => ageLooks.findLast((look) => age >= look.from) ?? ageLooks[0];
export const clampAge = (age: number): number => Math.max(MIN_AGE, Math.min(MAX_AGE, Math.round(age)));
