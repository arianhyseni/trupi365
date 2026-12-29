import abs from '../assets/muscles/abs.webp';
import arms from '../assets/muscles/arms.webp';
import back from '../assets/muscles/back.webp';
import chest from '../assets/muscles/chest.webp';
import glutes from '../assets/muscles/glutes.webp';
import legs from '../assets/muscles/legs.webp';
import shoulders from '../assets/muscles/shoulders.webp';
import home from '../assets/places/home.webp';
import swimming from '../assets/sports/swimming-small.webp';
import { t } from '../i18n';
import type { Muscle } from './muscles';
import { SHOW_SWIMMING } from './swimming';

/** A part of the body that the exercise library is sorted by. */
export interface BodyArea {
  id: string;
  /** The last part of its address. The English one is in i18n/address.ts. */
  slug: string;
  name: string;
  /** What the page is called, in the words people search for. */
  title: string;
  image: string;
  /** Empty for swimming and for training at home, which work the whole body. */
  muscles: Muscle[];
}

export const bodyAreas: BodyArea[] = [
  { id: 'glutes', slug: 'ushtrime-per-vithe', name: t('Vithet'), title: t('Ushtrime për vithe'), image: glutes, muscles: ['gluteal'] },
  { id: 'legs', slug: 'ushtrime-per-kembe', name: t('Këmbët'), title: t('Ushtrime për këmbë'), image: legs, muscles: ['quadriceps', 'hamstring', 'calves', 'adductors', 'tibialis'] },
  { id: 'abs', slug: 'ushtrime-per-bark', name: t('Barku'), title: t('Ushtrime për bark'), image: abs, muscles: ['abs', 'obliques'] },
  { id: 'back', slug: 'ushtrime-per-shpine', name: t('Shpina'), title: t('Ushtrime për shpinë'), image: back, muscles: ['upper-back', 'lower-back', 'trapezius'] },
  { id: 'chest', slug: 'ushtrime-per-gjoks', name: t('Gjoksi'), title: t('Ushtrime për gjoks'), image: chest, muscles: ['chest'] },
  { id: 'shoulders', slug: 'ushtrime-per-supe', name: t('Supet'), title: t('Ushtrime për supe'), image: shoulders, muscles: ['deltoids'] },
  { id: 'arms', slug: 'ushtrime-per-krahe', name: t('Krahët'), title: t('Ushtrime për krahë'), image: arms, muscles: ['biceps', 'triceps', 'forearm'] },
  ...(SHOW_SWIMMING ? [{ id: 'swimming', slug: 'ushtrime-noti', name: t('Not'), title: t('Not'), image: swimming, muscles: [] }] : []),
];

/** Not a part of the body, but a page like theirs: the exercises that need nothing but a floor or a wall. */
export const homeArea: BodyArea = { id: 'home', slug: 'ushtrime-ne-shtepi', name: t('Në shtëpi'), title: t('Ushtrime në shtëpi, pa pajisje'), image: home, muscles: [] };

/** Every part with a page of its own. */
export const areaPages = [homeArea, ...bodyAreas];

/** The part of the body an exercise belongs to first. */
export const areaOf = (main: Muscle[]): BodyArea | undefined => bodyAreas.find((area) => area.muscles.includes(main[0]));

/** The address of the list with every exercise. */
export const ALL_EXERCISES = '/ushtrimet/te-gjitha-ushtrimet';
