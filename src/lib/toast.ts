import { useSyncExternalStore } from 'react';

/** What an alert says decides how it looks and moves, see toasts.css. */
export type ToastLook =
  /** Something was saved. */
  | 'saved'
  /** Something was deleted, and can come back while the bar runs out. */
  | 'undo'
  /** Something did not work. */
  | 'error'
  /** A file or a program is ready. Its object rises behind the alert. */
  | 'ready'
  /** The alert fills up as far as the week is done. */
  | 'progress'
  /** A new message. */
  | 'ping'
  /** A full week or a record. */
  | 'win';

export interface NewToast {
  look: ToastLook;
  title: string;
  text?: string;
  /** One of our 3D objects. */
  image?: string;
  /** How much of the week is done. */
  done?: { days: number; of: number };
  /** What the alert can do. It closes afterwards, and stays when that fails. */
  action?: { label: string; run: () => void | Promise<void> };
  /** With `undo`: something was changed, not deleted, so there is no bin. */
  changed?: boolean;
  /** Where a press leads. */
  to?: string;
  /** The page says it to screen readers already. */
  silent?: boolean;
}

export interface Toast extends NewToast {
  id: number;
  /** On its way out. */
  leaving?: true;
}

/** How long each stays in front, in milliseconds. */
export const toastTime: Record<ToastLook, number> = { saved: 3500, progress: 5500, ready: 5500, win: 7000, ping: 8000, error: 8000, undo: 10_000 };
/** The way out, as long as in toasts.css. */
const LEAVE = 220;
const MOST = 4;

let all: readonly Toast[] = [];
let lastId = 0;
const nothing: readonly Toast[] = [];
const listeners = new Set<() => void>();

function set(next: readonly Toast[]) {
  all = next;
  listeners.forEach((listener) => listener());
}

/** The alerts on the page, newest first. */
export const toasts = () => all;

/** Shows an alert above the page, also after the page changes. */
export function toast(next: NewToast): number {
  const id = ++lastId;
  // Of what was saved and of the same news, only the newest counts. Nothing that can still be taken back is pushed out while others can go.
  const kept = all.filter((o) => !(o.look === next.look && (o.look === 'saved' || (o.look !== 'undo' && o.title === next.title && o.text === next.text))));
  while (kept.length >= MOST) {
    const oldest = kept.findLastIndex((o) => o.look !== 'undo');
    kept.splice(oldest < 0 ? kept.length - 1 : oldest, 1);
  }
  set([{ ...next, id }, ...kept]);
  return id;
}

export function dismiss(id: number) {
  if (!all.some((o) => o.id === id && !o.leaving)) return;
  set(all.map((o) => (o.id === id ? { ...o, leaving: true } : o)));
  setTimeout(() => set(all.filter((o) => o.id !== id)), LEAVE);
}

/** When another person signs in, nothing of the last one stays. */
export const clearToasts = () => { if (all.length) set(nothing); };

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const useToasts = () => useSyncExternalStore(subscribe, toasts, () => nothing);
