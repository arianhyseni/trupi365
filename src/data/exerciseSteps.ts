import { lang } from '../i18n';

/** How to do each exercise, in the language of the page. Only that language is loaded. */
export const exerciseSteps = (lang === 'en' ? await import('./steps/en') : await import('./steps/sq')).steps;
