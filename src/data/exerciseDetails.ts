import type { Phase } from '../lib/movement';
import { exercises } from './exercises';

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
    equipment: 'Peshë dore ose kettlebell',
    audience: 'Fillestar dhe lart',
    phaseNames: { down: 'Ulja, 3 sekonda', hold: 'Ndalo poshtë, 1 sekondë', up: 'Ngritja, 1 sekondë', rest: 'Lart, merr frymë' },
    steps: [
      { title: 'Mbaje peshën te gjoksi', text: 'Kape peshën e dorës vertikalisht me të dy duart. Bërrylat drejt dyshemesë.' },
      { title: 'Vendos këmbët', text: 'Sa gjerësia e shpatullave, me gishtat pak jashtë. Merr frymë dhe shtrëngo barkun.' },
      { title: 'Ulu për 3 sekonda', text: 'Ijet dhe gjunjët lëvizin bashkë. Gjunjët ndjekin drejtimin e gishtave.' },
      { title: 'Ndalo një sekondë, pastaj ngrihu', text: 'Shtyje dyshemenë me gjithë shputën. Nxirre frymën duke u ngritur.' },
    ],
    doses: [
      { level: 'Fillestar', dose: '3 × 8', note: 'Me një peshë dore të lehtë, derisa teknika të jetë e sigurt.', rest: '60 sekonda' },
      { level: 'Mesatar', dose: '3 × 10', note: 'Me tempon 3-1-1. Shto peshë kur i bën të gjitha 10 me teknikë të pastër.', rest: '75 sekonda' },
      { level: 'I avancuar', dose: '4 × 8', note: 'Me 2 sekonda ndalesë poshtë dhe peshën e dorës më të rëndë që e kontrollon.', rest: '90 sekonda' },
    ],
    effort: 'Zgjidh një peshë që në fund të serisë të mbeten edhe 2 ose 3 përsëritje në rezervë.',
    mistakes: [
      { title: 'Gjunjët mbyllen përbrenda', fix: 'ule peshën dhe mendo sikur po e hap dyshemenë me këmbë.' },
      { title: 'Thembrat ngrihen', fix: 'hapi pak më shumë këmbët, ose vendos një pllakë të hollë nën thembra.' },
      { title: 'Pesha largohet nga gjoksi', fix: 'mbaje peshën e dorës ngjitur me gjoksin gjatë gjithë lëvizjes.' },
    ],
    swaps: [
      { kind: 'Më lehtë', name: 'Ulje deri te karrigia', text: 'Prek karrigen lehtë dhe ngrihu.' },
      { kind: 'Pa pajisje', name: 'Ulje pa peshë, me ndalesë', text: 'Qëndro 3 sekonda poshtë në çdo përsëritje.' },
      { kind: 'Më vështirë', name: 'Ulje me shtangë (squat)', text: 'Kur i bën 3 × 12 me lehtësi me peshën e dorës më të rëndë.' },
    ],
  },
};
