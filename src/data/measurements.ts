import { t } from '../i18n';

export const measuredParts = ['waist', 'hips', 'chest', 'arm', 'thigh', 'calf'] as const;
export type MeasuredPart = (typeof measuredParts)[number];

/** Where the tape goes. The same place each time matters more than the exact one. `start` is where the tape stands before the first note. */
export const partInfo: Record<MeasuredPart, { name: string; how: string; start: number }> = {
  waist: { name: t('Beli'), how: t('Mes brinjës së fundit dhe kockës së legenit, pasi të nxjerrësh frymën.'), start: 80 },
  hips: { name: t('Rreth vitheve'), how: t('Aty ku vithet janë më të gjera, me këmbët bashkë.'), start: 98 },
  chest: { name: t('Gjoksi'), how: t('Aty ku gjoksi është më i gjerë, me krahët poshtë.'), start: 95 },
  arm: { name: t('Krahu'), how: t('Në mes të krahut të sipërm, me krahun lëshuar.'), start: 30 },
  thigh: { name: t('Kofsha'), how: t('Në mes, midis ijës dhe gjurit, duke qëndruar drejt.'), start: 56 },
  calf: { name: t('Pulpa'), how: t('Aty ku pulpa është më e trashë, duke qëndruar drejt.'), start: 37 },
};
