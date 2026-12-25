import { lang } from '../i18n';

/** With the Albanian decimal comma, or the English point. */
export const formatNumber = (value: number) => (lang === 'en' ? String(value) : String(value).replace('.', ','));

/** Lower case without ë and ç marks, so "terheqje" finds "Tërheqje". */
export const plain = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** A name as the last part of an address. */
export const slugOf = (name: string) => plain(name).replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
