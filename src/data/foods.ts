import { t } from '../i18n';

export interface FoodGroup {
  /** Lines on a 24 by 24 grid. */
  icon: string;
  name: string;
  examples?: string;
  hint?: string;
}

export const leaf = 'M5 19C4 10 9 4.5 20 4c.5 11-5 16-13 14.5M5 21c1-5 4-8.5 9-11';

// Foods from the plan the trainer approved on 26/12/2026.
export const eatOften: FoodGroup[] = [
  { icon: leaf, name: t('Perime dhe fruta'), examples: t('Spinaq, lakër, speca, domate, karrota, mollë, kumbulla'), hint: t('Së paku 400 g në ditë, rreth 5 grushte') },
  { icon: 'M4 14c0 4 3.5 6 7 5.5C17 18.7 20.5 13 20 5c-2 5-5 6.5-9 7-3.5.4-7-.5-7 2ZM8.5 15.8h.01M12.2 15h.01M15.6 12.6h.01', name: t('Bishtajore'), examples: t('Fasule, thjerrëza, qiqra, bizele') },
  { icon: 'M3 12c3-5 9-6.5 14-2l4-3v10l-4-3c-5 4.5-11 3-14-2ZM7.5 11.3h.01', name: t('Peshk, mish pule dhe vezë'), examples: t('Troftë, sardele, gjoks pule, vezë të ziera') },
  { icon: 'M8.5 3h7M9 3v4L6.5 10.5V19A2 2 0 0 0 8.5 21h7a2 2 0 0 0 2-2v-8.5L15 7V3M6.5 14h11', name: t('Qumësht dhe kos pa sheqer'), examples: t('Kos, gjizë, qumësht, pak djathë') },
  { icon: 'M12 21V9M12 9c-2-1.5-2-4 0-6 2 2 2 4.5 0 6ZM12 14c-3 0-4.5-1.5-4.5-4.5C10.5 9.5 12 11 12 14ZM12 14c3 0 4.5-1.5 4.5-4.5C13.5 9.5 12 11 12 14ZM12 19c-3 0-4.5-1.5-4.5-4.5C10.5 14.5 12 16 12 19ZM12 19c3 0 4.5-1.5 4.5-4.5C13.5 14.5 12 16 12 19Z', name: t('Drithëra të plota'), examples: t('Bukë integrale, tërshërë, bullgur, oriz integral') },
  { icon: 'M12 3c4 5 6.5 8 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 11 8 8 12 3Z', name: t('Vaj ulliri dhe arra'), examples: t('Vaj ulliri, arra, bajame, lajthi pa kripë') },
];

const better = (food: string) => t('Më mirë: {food}', { food });

/** Alcohol comes after these, because its text depends on the member. */
export const eatLess: FoodGroup[] = [
  { icon: 'M7 6.5 8.5 3.5h7L17 6.5v11l-1.5 3h-7L7 17.5ZM7 6.5h10M7 17.5h10', name: t('Pije me sheqer'), examples: t('Lëngje me gaz, pije energjike, çaj me shumë sheqer'), hint: better(t('ujë ose çaj pa sheqer')) },
  { icon: 'M3.5 14 14 5.5c4 0 6.5 3 6.5 8.5ZM3.5 14v5.5h17V14M3.5 16.8h17', name: t('Ëmbëlsira'), examples: t('Bakllava, trileçe, tullumba, biskota'), hint: better(t('fruta ose kos me arra')) },
  { icon: 'M5.5 18.5c-2.5-2.5-1-6 2-9s6.5-4.5 9-2 1 6-2 9-6.5 4.5-9 2ZM16.5 7.5l2.5-2.5M5.5 18.5l-2 2M9 12l1.5 1.5M12 9l1.5 1.5', name: t('Mish i përpunuar dhe i kuq'), examples: t('Suxhuk, sallam, salsiçe. Mish i kuq deri 3 herë në javë'), hint: better(t('pulë, peshk ose fasule')) },
  { icon: 'M8 9h8l1.5 9.5a2 2 0 0 1-2 2.5h-7a2 2 0 0 1-2-2.5ZM8 9c0-3.5 1.5-5.5 4-5.5s4 2 4 5.5M10.8 6.5h.01M13.2 6.5h.01', name: t('Ushqime të kripura'), examples: t('Turshi, çips, djathë i kripur, supa të gatshme'), hint: better(t('erëza, limon dhe hudhër')) },
  { icon: 'M2.5 11h13v1.5a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5ZM15.5 11.5l6-2M6 8c0-1.5 1-1.5 1-3M11 8c0-1.5 1-1.5 1-3', name: t('Të skuqura dhe brumëra të yndyrshme'), examples: t('Patate të skuqura, petulla, byrek me shumë vaj'), hint: better(t('të pjekura në furrë')) },
];

export const alcohol: FoodGroup = { icon: 'M7 3.5h10c0 5-1.5 8-5 8s-5-3-5-8ZM12 11.5v9M8.5 20.5h7', name: t('Alkool') };
