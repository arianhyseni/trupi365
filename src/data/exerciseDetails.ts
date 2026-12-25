import type { Phase } from '../lib/movement';
import { exercises } from './exercises';
import { t } from '../i18n';

export interface ExerciseDetail {
  equipment: string;
  audience: string;
  /** What to do in each part of the movement. */
  phaseNames: Record<Phase, string>;
  steps: { title: string; text: string }[];
  doses: { level: string; dose: string; note: string; rest: string }[];
  effort: string;
  mistakes: { title: string; fix: string }[];
  swaps: { kind: string; name: string; text: string }[];
}

// Draft content. Steps, angles and doses still need the trainer's approval.
export const exerciseDetails: Record<string, ExerciseDetail> = {
  [exercises.goblet.slug]: {
    equipment: t('Peshë dore ose kettlebell'),
    audience: t('Fillestar dhe lart'),
    phaseNames: { down: t('Ulja, 3 sekonda'), hold: t('Ndalo poshtë, 1 sekondë'), up: t('Ngritja, 1 sekondë'), rest: t('Lart, merr frymë') },
    steps: [
      { title: t('Mbaje peshën te gjoksi'), text: t('Kape peshën e dorës vertikalisht me të dy duart. Bërrylat drejt dyshemesë.') },
      { title: t('Vendos këmbët'), text: t('Sa gjerësia e shpatullave, me gishtat pak jashtë. Merr frymë dhe shtrëngo barkun.') },
      { title: t('Ulu për 3 sekonda'), text: t('Ijet dhe gjunjët lëvizin bashkë. Gjunjët ndjekin drejtimin e gishtave.') },
      { title: t('Ndalo një sekondë, pastaj ngrihu'), text: t('Shtyje dyshemenë me gjithë shputën. Nxirre frymën duke u ngritur.') },
    ],
    doses: [
      { level: t('Fillestar'), dose: '3 × 8', note: t('Me një peshë dore të lehtë, derisa teknika të jetë e sigurt.'), rest: t('60 sekonda') },
      { level: t('Mesatar'), dose: '3 × 10', note: t('Me tempon 3-1-1. Shto peshë kur i bën të gjitha 10 me teknikë të pastër.'), rest: t('75 sekonda') },
      { level: t('I avancuar'), dose: '4 × 8', note: t('Me 2 sekonda ndalesë poshtë dhe peshën e dorës më të rëndë që e kontrollon.'), rest: t('90 sekonda') },
    ],
    effort: t('Zgjidh një peshë që në fund të serisë të mbeten edhe 2 ose 3 përsëritje në rezervë.'),
    mistakes: [
      { title: t('Gjunjët mbyllen përbrenda'), fix: t('ule peshën dhe mendo sikur po e hap dyshemenë me këmbë.') },
      { title: t('Thembrat ngrihen'), fix: t('hapi pak më shumë këmbët, ose vendos një pllakë të hollë nën thembra.') },
      { title: t('Pesha largohet nga gjoksi'), fix: t('mbaje peshën e dorës ngjitur me gjoksin gjatë gjithë lëvizjes.') },
    ],
    swaps: [
      { kind: t('Më lehtë'), name: t('Ulje deri te karrigia'), text: t('Prek karrigen lehtë dhe ngrihu.') },
      { kind: t('Pa pajisje'), name: t('Ulje pa peshë, me ndalesë'), text: t('Qëndro 3 sekonda poshtë në çdo përsëritje.') },
      { kind: t('Më vështirë'), name: t('Ulje me shtangë (squat)'), text: t('Kur i bën 3 × 12 me lehtësi me peshën e dorës më të rëndë.') },
    ],
  },
};
