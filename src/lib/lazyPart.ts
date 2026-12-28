import { lazy, type ComponentType } from 'react';

const KEY = 'trupi365.reload-part';
const PAUSE = 60_000;

/** Whether to open the page again now. Not twice in a minute, so a part that stays missing cannot reload the page forever. */
export function mayReload(storage: Pick<Storage, 'getItem' | 'setItem'>, now: number): boolean {
  if (now - Number(storage.getItem(KEY) ?? 0) < PAUSE) return false;
  storage.setItem(KEY, String(now));
  return true;
}

/** Opens the page again, unless that happened just now. */
export function reload(): boolean {
  try {
    if (!navigator.onLine || !mayReload(sessionStorage, Date.now())) return false;
  } catch {
    return false;
  }
  location.reload();
  return true;
}

/**
 * A part of the site that loads when it is first shown. After an update its old file is gone,
 * so a page that was open all along loads again and gets the new one.
 */
export function lazyPart<Props>(load: () => Promise<ComponentType<Props>>) {
  return lazy(() => load().then((part) => ({ default: part }), (error: unknown) => {
    if (reload()) return new Promise<never>(() => {});
    throw error;
  }));
}
