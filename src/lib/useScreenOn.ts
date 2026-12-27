import { useEffect } from 'react';

/** Keeps the screen on, for example while a class runs. Not every browser can. */
export function useScreenOn(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let ended = false;
    const ask = () => navigator.wakeLock.request('screen').then((l) => { if (ended) void l.release(); else lock = l; }, () => {});
    // The browser lets go of it whenever the page is hidden.
    const again = () => { if (document.visibilityState === 'visible') void ask(); };
    void ask();
    document.addEventListener('visibilitychange', again);
    return () => { ended = true; document.removeEventListener('visibilitychange', again); void lock?.release(); };
  }, [on]);
}
