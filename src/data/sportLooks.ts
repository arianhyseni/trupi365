import type { Sport } from '../account/options';
import aerobics from '../assets/sports/aerobics.webp';
import aerobicsAlone from '../assets/sports/aerobics-alone.webp';
import aerobicsSmall from '../assets/sports/aerobics-small.webp';
import aerobicsTiny from '../assets/sports/aerobics-tiny.webp';
import crossfit from '../assets/sports/crossfit.webp';
import crossfitAlone from '../assets/sports/crossfit-alone.webp';
import crossfitSmall from '../assets/sports/crossfit-small.webp';
import crossfitTiny from '../assets/sports/crossfit-tiny.webp';
import fitness from '../assets/sports/fitness.webp';
import fitnessAlone from '../assets/sports/fitness-alone.webp';
import fitnessSmall from '../assets/sports/fitness-small.webp';
import fitnessTiny from '../assets/sports/fitness-tiny.webp';
import hiit from '../assets/sports/hiit.webp';
import hiitAlone from '../assets/sports/hiit-alone.webp';
import hiitSmall from '../assets/sports/hiit-small.webp';
import hiitTiny from '../assets/sports/hiit-tiny.webp';
import other from '../assets/sports/other.webp';
import otherAlone from '../assets/sports/other-alone.webp';
import otherSmall from '../assets/sports/other-small.webp';
import otherTiny from '../assets/sports/other-tiny.webp';
import swimming from '../assets/sports/swimming.webp';
import swimmingAlone from '../assets/sports/swimming-alone.webp';
import swimmingSmall from '../assets/sports/swimming-small.webp';
import { t } from '../i18n';

export interface SportLook {
  /** Color of the page while this sport is chosen, as an OKLCH hue. */
  hue: number;
  /** The sport's equipment on black, lit in the color of the sport. */
  image: string;
  /** The same picture, cropped to a square. */
  small: string;
  /** Its equipment cut out, for the middle of the wheel. */
  alone: string;
  /** The same, 240 pixels wide, for the row at the end of the page. Swimming is not shown there. */
  tiny?: string;
  /** Finishes "Vazhdo me ...". */
  withName: string;
  /** For the wheel of sports, when the full name is too long. */
  shortName?: string;
  text: string;
}

// Draft texts, not yet checked by the trainer.
export const sportLooks: Record<Sport, SportLook> = {
  fitness: {
    hue: 240, image: fitness, small: fitnessSmall, alone: fitnessAlone, tiny: fitnessTiny, withName: t('fitnes'),
    text: t('Forcë dhe formë, me pesha ose me trupin tënd.'),
  },
  aerobics: {
    hue: 352, image: aerobics, small: aerobicsSmall, alone: aerobicsAlone, tiny: aerobicsTiny, withName: t('aerobi'),
    text: t('Lëvizje me ritëm, për zemrën dhe frymëmarrjen.'),
  },
  hiit: {
    hue: 288, image: hiit, small: hiitSmall, alone: hiitAlone, tiny: hiitTiny, withName: 'HIIT',
    text: t('Punë e shkurtër dhe e fortë, me pushime të matura.'),
  },
  crossfit: {
    hue: 262, image: crossfit, small: crossfitSmall, alone: crossfitAlone, tiny: crossfitTiny, withName: t('stërvitje funksionale'), shortName: t('Funksionale'),
    text: t('Forcë dhe kondicion bashkë, në raunde.'),
  },
  swimming: {
    hue: 208, image: swimming, small: swimmingSmall, alone: swimmingAlone, withName: t('not'),
    text: t('Teknikë dhe qëndrueshmëri, metër pas metri.'),
  },
  other: {
    hue: 182, image: other, small: otherSmall, alone: otherAlone, tiny: otherTiny, withName: t('një sport tjetër'),
    text: t('Lëvizshmëri, zgjatje ose një sport që nuk e sheh këtu.'),
  },
};
