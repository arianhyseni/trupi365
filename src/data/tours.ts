import { t } from '../i18n';
import type { TourName } from '../lib/help';

export interface TourStep {
  /** What the balloon points at. A step without it on the page is left out. */
  at: string;
  title: string;
  text: string;
  /** The finger that shows what to do there. */
  finger?: 'tap' | 'slide' | 'hold';
}

/** Short on purpose: members look at the finger and hardly read. */
export const tours: Record<TourName, TourStep[]> = {
  week: [
    { at: '.day-columns', title: t('Kjo është java jote'), text: t('Prek një ditë ose rrëshqit gishtin mbi ditët.'), finger: 'slide' },
    { at: '.my-week__day .start .button', title: t('Këtu fillon'), text: t('Të tregojmë çdo ushtrim, hap pas hapi.'), finger: 'tap' },
    { at: '.muscle-map__stage', title: t('Muskujt që punojnë'), text: t('Ktheje trupin me gisht. Prek një muskul për ushtrimet e tij.'), finger: 'slide' },
    { at: '.my-week__settings', title: t('Bëje sipas vetes'), text: t('Këtu ndryshon ditët, sportin dhe programin.') },
    { at: '.menu a[href$="/kalendari"], .menu a[href$="/calendar"]', title: t('Çdo stërvitje ruhet'), text: t('Te kalendari i gjen të gjitha, bashkë me progresin tënd.'), finger: 'tap' },
    { at: '.dock a[href$="/kalendari"], .dock a[href$="/calendar"]', title: t('Çdo stërvitje ruhet'), text: t('Te kalendari i gjen të gjitha, bashkë me progresin tënd.'), finger: 'tap' },
  ],
  workout: [
    { at: '.workout .tape', title: t('Rrëshqit te numri yt'), text: t('Kështu shënon peshën, përsëritjet ose kohën.'), finger: 'slide' },
    { at: '.set-ring', title: t('Mbaje shtypur'), text: t('Kur e mbaron serinë, mbaje butonin derisa të mbushet. Pastaj nis pushimi.'), finger: 'hold' },
    { at: '.workout__about', title: t('Para se të fillosh'), text: t('Këtu gjen ngrohjen, muskujt dhe kur duhet të ndalosh.'), finger: 'tap' },
  ],
  class: [
    { at: '.lesson .training__buttons .button--accent', title: t('Fillo dhe ndiq figurën'), text: t('Ora ecën vetë. Mund ta ndalosh ose të kalosh përpara kur të duash.'), finger: 'tap' },
    { at: '.lesson .lesson__sound', title: t('Zgjidh zërin'), text: t('Të mban ritmin, që të mos e shikosh ekranin gjithë kohën.'), finger: 'tap' },
  ],
};
