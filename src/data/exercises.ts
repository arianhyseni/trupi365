import { t, type Text } from '../i18n';
import { localized } from '../i18n/content';
import type { Muscle } from './muscles';

export type ExerciseGroup = 'legs' | 'push' | 'pull' | 'core' | 'swim';

export interface Exercise {
  slug: string;
  name: string;
  english: string;
  /** Sets per workout. Swimming has 0: it colors the body but is not counted as sets. */
  sets: number;
  dose: string;
  equipment: Text;
  /** Each set counts as one full set. */
  main: Muscle[];
  /** Each set counts as half a set. */
  helping: Muscle[];
  group: ExerciseGroup;
}

// Draft content. Names, doses and muscles still need the trainer's approval.
export const exercises = localized({
  goblet: { slug: 'ulje-me-peshe-ne-gjoks', name: 'Ulje me peshë në gjoks', english: 'Goblet squat', sets: 3, dose: '3 × 10', equipment: 'Peshë dore', main: ['quadriceps', 'gluteal'], helping: ['abs'], group: 'legs' },
  bridge: { slug: 'ngritje-e-vitheve-ne-dysheme', name: 'Ngritje e vitheve në dysheme', english: 'Glute bridge', sets: 3, dose: '3 × 12', equipment: 'Pa pajisje', main: ['gluteal'], helping: ['hamstring'], group: 'legs' },
  lunge: { slug: 'hap-prapa', name: 'Hap prapa', english: 'Reverse lunge', sets: 3, dose: '3 × 8 për këmbë', equipment: 'Pa pajisje', main: ['quadriceps', 'gluteal'], helping: ['hamstring'], group: 'legs' },
  plank: { slug: 'derrasa-plank', name: 'Dërrasa (plank)', english: 'Plank', sets: 3, dose: '3 × 40 s', equipment: 'Pa pajisje', main: ['abs', 'obliques'], helping: ['deltoids'], group: 'core' },
  push: { slug: 'pompa', name: 'Pompa', english: 'Push-up', sets: 3, dose: '3 × 8–12', equipment: 'Pa pajisje', main: ['chest'], helping: ['triceps', 'deltoids'], group: 'push' },
  brow: { slug: 'terheqje-me-shirit', name: 'Tërheqje me shirit', english: 'Band row', sets: 3, dose: '3 × 12', equipment: 'Shirit', main: ['upper-back'], helping: ['biceps'], group: 'pull' },
  press: { slug: 'shtytje-mbi-koke', name: 'Shtytje mbi kokë', english: 'Overhead press', sets: 3, dose: '3 × 10', equipment: 'Pesha dore', main: ['deltoids'], helping: ['triceps'], group: 'push' },
  apart: { slug: 'hapje-me-shirit', name: 'Hapje me shirit', english: 'Band pull-apart', sets: 3, dose: '3 × 15', equipment: 'Shirit', main: ['upper-back'], helping: ['deltoids', 'trapezius'], group: 'pull' },
  rdl: { slug: 'perkulje-me-peshe-rdl', name: 'Përkulje me peshë (RDL)', english: 'Romanian deadlift', sets: 3, dose: '3 × 10', equipment: 'Pesha dore ose shtangë', main: ['hamstring', 'gluteal'], helping: ['lower-back'], group: 'legs' },
  calf: { slug: 'ngritje-ne-maje-te-gishtave', name: 'Ngritje në majë të gishtave', english: 'Calf raise', sets: 3, dose: '3 × 15', equipment: 'Pa pajisje', main: ['calves'], helping: [], group: 'legs' },
  march: { slug: 'marshim-i-shpejte', name: 'Marshim i shpejtë', english: 'Fast march', sets: 4, dose: '4 × 40 s', equipment: 'Pa pajisje', main: ['quadriceps'], helping: ['abs', 'calves'], group: 'core' },
  thrust: { slug: 'ulje-dhe-shtytje-mbi-koke', name: 'Ulje dhe shtytje mbi kokë', english: 'Thruster', sets: 4, dose: '4 × 40 s', equipment: 'Pesha dore të lehta', main: ['quadriceps', 'gluteal'], helping: ['deltoids'], group: 'legs' },
  taps: { slug: 'derrasa-me-prekje-supi', name: 'Dërrasa me prekje supi', english: 'Plank shoulder taps', sets: 4, dose: '4 × 40 s', equipment: 'Pa pajisje', main: ['abs'], helping: ['deltoids', 'obliques'], group: 'core' },
  side: { slug: 'hap-anash', name: 'Hap anash', english: 'Side lunge', sets: 4, dose: '4 × 40 s', equipment: 'Pa pajisje', main: ['gluteal'], helping: ['adductors', 'quadriceps'], group: 'legs' },
  bench: { slug: 'shtytje-ne-stol-bench-press', name: 'Shtytje në stol (bench press)', english: 'Bench press', sets: 4, dose: '4 × 6–8', equipment: 'Shtangë', main: ['chest'], helping: ['triceps', 'deltoids'], group: 'push' },
  incline: { slug: 'shtytje-e-pjerret', name: 'Shtytje e pjerrët', english: 'Incline press', sets: 3, dose: '3 × 10', equipment: 'Pesha dore', main: ['chest'], helping: ['deltoids', 'triceps'], group: 'push' },
  tri: { slug: 'triceps-ne-kabllo', name: 'Triceps në kabllo', english: 'Cable triceps pushdown', sets: 3, dose: '3 × 12', equipment: 'Kabllo', main: ['triceps'], helping: [], group: 'push' },
  pullup: { slug: 'terheqje-ne-shufer', name: 'Tërheqje në shufër', english: 'Pull-up', sets: 4, dose: '4 × 6', equipment: 'Shufër', main: ['upper-back'], helping: ['biceps', 'forearm'], group: 'pull' },
  row: { slug: 'terheqje-me-shtange-row', name: 'Tërheqje me shtangë (row)', english: 'Barbell row', sets: 3, dose: '3 × 8', equipment: 'Shtangë', main: ['upper-back'], helping: ['biceps', 'lower-back', 'trapezius'], group: 'pull' },
  curl: { slug: 'biceps-me-doreza', name: 'Biceps me pesha dore', english: 'Dumbbell curl', sets: 3, dose: '3 × 10', equipment: 'Pesha dore', main: ['biceps'], helping: ['forearm'], group: 'pull' },
  squat: { slug: 'ulje-me-shtange-squat', name: 'Ulje me shtangë (squat)', english: 'Barbell squat', sets: 4, dose: '4 × 6', equipment: 'Shtangë', main: ['quadriceps', 'gluteal'], helping: ['lower-back', 'adductors'], group: 'legs' },
  dead: { slug: 'ngritje-nga-toka-deadlift', name: 'Ngritje nga toka (deadlift)', english: 'Deadlift', sets: 3, dose: '3 × 5', equipment: 'Shtangë', main: ['hamstring', 'gluteal', 'lower-back'], helping: ['trapezius', 'forearm'], group: 'legs' },
  raise: { slug: 'ngritje-e-kembeve-ne-varje', name: 'Ngritje e këmbëve në varje', english: 'Hanging leg raise', sets: 3, dose: '3 × 10', equipment: 'Shufër', main: ['abs'], helping: ['obliques'], group: 'core' },
  free: { slug: 'kroll', name: 'Kroll', english: 'Front crawl', sets: 0, dose: '8 × 50 m', equipment: 'Pishinë', main: ['upper-back', 'deltoids'], helping: ['triceps', 'abs'], group: 'swim' },
  backs: { slug: 'not-ne-shpine', name: 'Not në shpinë', english: 'Backstroke', sets: 0, dose: '4 × 50 m', equipment: 'Pishinë', main: ['upper-back'], helping: ['deltoids', 'gluteal'], group: 'swim' },
  kick: { slug: 'kembe-me-derrase-noti', name: 'Këmbë me dërrasë noti', english: 'Kickboard kick', sets: 0, dose: '4 × 50 m', equipment: 'Pishinë', main: ['quadriceps'], helping: ['gluteal', 'calves'], group: 'swim' },
  easy: { slug: 'kroll-i-lehte', name: 'Kroll i lehtë', english: 'Easy front crawl', sets: 0, dose: '200 m', equipment: 'Pishinë', main: [], helping: ['upper-back', 'deltoids'], group: 'swim' },
} satisfies Record<string, Exercise>);

export type ExerciseId = keyof typeof exercises;

export const groupNames: Record<ExerciseGroup, string> = {
  legs: t('Këmbë dhe vithe'),
  push: t('Shtytje (Push)'),
  pull: t('Tërheqje (Pull)'),
  core: t('Bark dhe HIIT'),
  swim: t('Not'),
};
