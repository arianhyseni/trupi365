import abs from '../assets/muscles/abs.webp';
import arms from '../assets/muscles/arms.webp';
import back from '../assets/muscles/back.webp';
import chest from '../assets/muscles/chest.webp';
import glutes from '../assets/muscles/glutes.webp';
import legs from '../assets/muscles/legs.webp';
import shoulders from '../assets/muscles/shoulders.webp';
import swimming from '../assets/sports/swimming-small.webp';
import { t } from '../i18n';
import type { Muscle } from './muscles';
import { SHOW_SWIMMING } from './swimming';

/** A part of the body that the exercise library is sorted by. */
export interface BodyArea {
  /** Stands in the address, in both languages. */
  id: string;
  name: string;
  image: string;
  /** Empty for swimming, which works the whole body and has its own place. */
  muscles: Muscle[];
}

export const bodyAreas: BodyArea[] = [
  { id: 'glutes', name: t('Vithet'), image: glutes, muscles: ['gluteal'] },
  { id: 'legs', name: t('Këmbët'), image: legs, muscles: ['quadriceps', 'hamstring', 'calves', 'adductors', 'tibialis'] },
  { id: 'abs', name: t('Barku'), image: abs, muscles: ['abs', 'obliques'] },
  { id: 'back', name: t('Shpina'), image: back, muscles: ['upper-back', 'lower-back', 'trapezius'] },
  { id: 'chest', name: t('Gjoksi'), image: chest, muscles: ['chest'] },
  { id: 'shoulders', name: t('Supet'), image: shoulders, muscles: ['deltoids'] },
  { id: 'arms', name: t('Krahët'), image: arms, muscles: ['biceps', 'triceps', 'forearm'] },
  ...(SHOW_SWIMMING ? [{ id: 'swimming', name: t('Not'), image: swimming, muscles: [] }] : []),
];
