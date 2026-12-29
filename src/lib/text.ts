import { lang } from '../i18n';

/** With the Albanian decimal comma, or the English point. */
export const formatNumber = (value: number) => (lang === 'en' ? String(value) : String(value).replace('.', ','));

/** Whole, with a space after the thousands: "12 450". */
export const formatWhole = (value: number) => String(Math.round(value)).replace(/\B(?=(\d{3})+$)/g, '\u00a0');

/** Lower case without ë and ç marks, so "terheqje" finds "Tërheqje". */
export const plain = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** A name as the last part of an address. */
export const slugOf = (name: string) => plain(name).replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
