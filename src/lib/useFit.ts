import { useCallback } from 'react';

/** The part of its normal size that text may have, so all of it fits. Never larger than normal. */
export const fitOf = (room: number, words: number) => (words > room && room > 0 ? Math.floor((room / words) * 1000) / 1000 : 1);

/** Free room around each name in the bar. */
const GAP = 8;

/**
 * For the ref of a row of buttons: makes the names in it smaller (--fit) when they don't all fit beside each other.
 * It measures, because a narrow screen, large text in the settings of the phone and changed words all matter.
 */
export function useFit() {
  return useCallback((row: HTMLElement | null) => {
    if (!row) return;
    const fit = () => {
      row.style.setProperty('--fit', '1');
      const { paddingLeft, paddingRight } = getComputedStyle(row);
      const names = [...row.querySelectorAll<HTMLElement>(':scope > * > span:not(.visually-hidden)')];
      const words = names.reduce((sum, name) => sum + name.scrollWidth, 0);
      row.style.setProperty('--fit', String(fitOf(row.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) - GAP * names.length, words)));
    };
    fit();
    // The names change their size when the typeface arrives or another tab opens.
    const watcher = new ResizeObserver(fit);
    watcher.observe(row);
    const watchNames = () => row.querySelectorAll(':scope > * > span').forEach((name) => watcher.observe(name));
    watchNames();
    const members = new MutationObserver(() => { fit(); watchNames(); });
    members.observe(row, { childList: true, subtree: true, characterData: true });
    return () => { watcher.disconnect(); members.disconnect(); };
  }, []);
}
