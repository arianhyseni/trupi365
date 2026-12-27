import { t } from '../i18n';
import type { TestPart } from '../lib/startTest';
import type { TapeScale } from '../lib/tape';
import type { PushKind } from './startTest';

export const pushKindOptions: { value: PushKind; label: string }[] = [
  { value: 'wall', label: t('Në mur') },
  { value: 'incline', label: t('Në karrige ose stol') },
  { value: 'knee', label: t('Në gjunjë') },
  { value: 'full', label: t('Të plota') },
];
export const pushFigures: Record<PushKind, string> = { wall: 'wallPushUp', incline: 'inclinePushUp', knee: 'kneePushUp', full: 'pushUp' };

interface TestText {
  title: string;
  /** Not part of the level. */
  extra?: true;
  figure?: string;
  steps: string[];
  /** What the member writes down. */
  label: string;
  unit: string;
  scale: TapeScale;
}

/** How each test is done. */
export const testTexts: Record<TestPart, TestText> = {
  push: {
    title: t('Pompa'),
    steps: [
      t('Zgjidh llojin që mund ta bësh me teknikë të pastër.'),
      t('Mbaje trupin drejt, nga koka te gjunjët ose te thembrat.'),
      t('Zbrit me kontroll, pastaj shtyj derisa t\'i drejtosh krahët.'),
      t('Vazhdo pa pushim dhe ndalo kur të prishet teknika, për shembull kur të bie beli.'),
    ],
    label: t('Sa pompa bëre?'), unit: t('pompa'), scale: { step: 1, min: 0, max: 200, long: 5, start: 10 },
  },
  chair: {
    title: t('Ulje dhe ngritje nga karrigia'), figure: 'chairSquat',
    steps: [
      t('Merr një karrige të fortë, pa rrota, rreth 43 cm të lartë. Mbështete për muri.'),
      t('Ulu në mes të karriges, me shputat në dysheme dhe krahët të kryqëzuar në gjoks.'),
      t('Provoje 1 ose 2 herë, pastaj nise orën.'),
      t('Ngrihu derisa të drejtohesh plotësisht, pastaj ulu përsëri, derisa të dëgjosh sinjalin.'),
    ],
    label: t('Sa herë u ngrite?'), unit: t('herë'), scale: { step: 1, min: 0, max: 100, long: 5, start: 15 },
  },
  plank: {
    title: t('Dërrasa (plank)'), figure: 'plank',
    steps: [
      t('Mbështetu në parakrahë, me bërrylat nën supe, dhe në majat e këmbëve.'),
      t('Mbaje trupin drejt, shtrëngo barkun dhe vithet, dhe merr frymë normalisht.'),
      t('Nëse të bie ose të ngrihet beli, drejtohu. Herën e dytë, ndalo.'),
    ],
    label: t('Sa sekonda e mbajte?'), unit: 's', scale: { step: 1, min: 0, max: 120, long: 10, start: 30 },
  },
  waist: {
    title: t('Beli'), extra: true,
    steps: [
      t('Gjej mesin mes brinjës së fundit dhe majës së kockës së ijës.'),
      t('Vendose metrin rreth trupit, drejt dhe pa e shtrënguar.'),
      t('Nxirr frymën normalisht dhe lexo numrin. Mate edhe një herë.'),
    ],
    label: t('Sa cm e ke belin?'), unit: 'cm', scale: { step: 0.5, min: 40, max: 200, long: 10, start: 80 },
  },
  step: {
    title: t('Testi me shkallë'), extra: true, figure: 'stepUp',
    steps: [
      t('Përdor një shkallë ose stol të fortë, 30,5 cm të lartë, që nuk lëviz.'),
      t('Ngjitu dhe zbrit me tingullin: lart, lart, poshtë, poshtë, për 3 minuta.'),
      t('Ulu menjëherë dhe numëroje pulsin për 1 minutë të plotë.'),
    ],
    label: t('Sa rrahje numërove?'), unit: t('rrahje'), scale: { step: 1, min: 30, max: 230, long: 10, start: 100 },
  },
};
