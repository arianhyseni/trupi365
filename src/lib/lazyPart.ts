import { createElement, lazy, useState, type ComponentType } from 'react';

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
 * `load` gets a part before it is shown. Then it is there at once, as a page that the build wrote needs it.
 */
export function lazyPart<Props extends object>(load: () => Promise<ComponentType<Props>>) {
  let loaded: ComponentType<Props> | undefined;
  const get = async () => (loaded = await load());
  const Lazy = lazy(() => get().then((part) => ({ default: part }), (error: unknown) => {
    if (reload()) return new Promise<never>(() => {});
    throw error;
  })) as unknown as ComponentType<Props>;
  function Part(props: Props) {
    // The choice stays the same while it is shown, so the part never starts over.
    const [part] = useState(() => loaded ?? Lazy);
    return createElement(part, props);
  }
  return Object.assign(Part, { load: get });
}
