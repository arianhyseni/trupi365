import type { Sport } from '../account/options';
import aerobics from '../assets/sports/aerobics.webp';
import aerobicsSmall from '../assets/sports/aerobics-small.webp';
import crossfit from '../assets/sports/crossfit.webp';
import crossfitSmall from '../assets/sports/crossfit-small.webp';
import fitness from '../assets/sports/fitness.webp';
import fitnessSmall from '../assets/sports/fitness-small.webp';
import hiit from '../assets/sports/hiit.webp';
import hiitSmall from '../assets/sports/hiit-small.webp';
import other from '../assets/sports/other.webp';
import otherSmall from '../assets/sports/other-small.webp';
import swimming from '../assets/sports/swimming.webp';
import swimmingSmall from '../assets/sports/swimming-small.webp';
import { t } from '../i18n';

export interface SportLook {
  /** Color of the page while this sport is chosen, as an OKLCH hue. */
  hue: number;
  /** The sport's equipment on black, lit in the color of the sport. */
  image: string;
  /** The same picture, cropped to a square. */
  small: string;
  alt: string;
  /** Finishes "Vazhdo me ...". */
  withName: string;
  /** For the narrow row of names on the first page, when the full name is too long. */
  shortName?: string;
  text: string;
}

// Draft texts, not yet checked by the trainer.
export const sportLooks: Record<Sport, SportLook> = {
  fitness: {
    hue: 240, image: fitness, small: fitnessSmall, alt: t('Dy pesha dore'), withName: t('fitnes'),
    text: t('Forcë dhe formë, me pesha ose me trupin tënd.'),
  },
  aerobics: {
    hue: 352, image: aerobics, small: aerobicsSmall, alt: t('Shkallë aerobie dhe litar kërcimi'), withName: t('aerobi'),
    text: t('Lëvizje me ritëm, për zemrën dhe frymëmarrjen.'),
  },
  hiit: {
    hue: 288, image: hiit, small: hiitSmall, alt: t('Kronometër'), withName: 'HIIT',
    text: t('Punë e shkurtër dhe e fortë, me pushime të matura.'),
  },
  crossfit: {
    hue: 262, image: crossfit, small: crossfitSmall, alt: t('Kettlebell dhe disk peshe'), withName: t('stërvitje funksionale'), shortName: t('Funksionale'),
    text: t('Forcë dhe kondicion bashkë, në raunde.'),
  },
  swimming: {
    hue: 208, image: swimming, small: swimmingSmall, alt: t('Korsi pishine'), withName: t('not'),
    text: t('Teknikë dhe qëndrueshmëri, metër pas metri.'),
  },
  other: {
    hue: 182, image: other, small: otherSmall, alt: t('Tapet stërvitjeje dhe dy blloqe'), withName: t('një sport tjetër'),
    text: t('Lëvizshmëri, zgjatje ose një sport që nuk e sheh këtu.'),
  },
};
