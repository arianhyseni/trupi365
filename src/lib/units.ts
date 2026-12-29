import { useSyncExternalStore } from 'react';
import { formatNumber } from './text';

/** How lifted weights are shown. They are always saved in kilograms. The weight of the body stays in kilograms everywhere. */
export type Unit = 'kg' | 'lb';

const KEY = 'trupi365:njesia';
const KG_PER_LB = 0.45359237;

const read = (): Unit => {
  try { return localStorage.getItem(KEY) === 'lb' ? 'lb' : 'kg'; } catch { return 'kg'; }
};

let unit = read();
const listeners = new Set<() => void>();

export const readUnit = () => unit;
export function keepUnit(next: Unit) {
  unit = next;
  try { localStorage.setItem(KEY, next); } catch { /* The choice then lasts while the page is open. */ }
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
/** The unit this member chose on this device. A page that uses it shows its weights again when it changes. */
export const useUnit = () => useSyncExternalStore(subscribe, readUnit, (): Unit => 'kg');

/** Kilograms in the chosen unit. Pounds are rounded to a half, which gives back the number that was typed. */
export const toShown = (kg: number, to: Unit = unit) => (to === 'kg' ? kg : Math.round((kg / KG_PER_LB) * 2) / 2);
/** A number in the chosen unit as kilograms, with two decimals like everything that is saved. */
export const toKg = (shown: number, from: Unit = unit) => (from === 'kg' ? shown : Math.round(shown * KG_PER_LB * 100) / 100);

/** A sum of kilograms in the chosen unit, whole and with a space after the thousands: "12 450". */
export const totalNumber = (kg: number) => String(Math.round(toShown(kg))).replace(/\B(?=(\d{3})+$)/g, '\u00a0');

/** "40 kg", or "88 lb" for members who chose pounds. */
export const weightText = (kg: number) => `${formatNumber(toShown(kg))}\u00a0${unit}`;
