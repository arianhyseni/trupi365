import { useSyncExternalStore } from 'react';

export type Theme = 'dark' | 'light';

/** The theme on the page. public/theme.js sets it before the app starts, and keeps it like the phone until the member chooses. */
export const readTheme = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

/** Colors the whole page, and this browser remembers it. */
export function chooseTheme(theme: Theme) {
  try {
    localStorage.setItem('trupi365.theme', theme);
  } catch {
    // The browser blocks storage, so the choice lasts until the page closes.
  }
  window.dispatchEvent(new CustomEvent('trupi365:choose-theme', { detail: theme }));
}

function subscribe(listener: () => void) {
  window.addEventListener('trupi365:theme', listener);
  return () => window.removeEventListener('trupi365:theme', listener);
}

/** For what is drawn on a canvas, which CSS cannot color. */
export const useTheme = () => useSyncExternalStore(subscribe, readTheme, (): Theme => 'dark');
