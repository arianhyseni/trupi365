import { useSyncExternalStore } from 'react';

export type Theme = 'dark' | 'light';

const KEY = 'trupi365.theme';
const listeners = new Set<() => void>();

export const readTheme = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

/** Colors the whole page, and this browser remembers it. */
export function chooseTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // The browser blocks storage, so the choice lasts until the page closes.
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export const useTheme = () => useSyncExternalStore(subscribe, readTheme);
