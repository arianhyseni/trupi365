import { useEffect, useRef } from 'react';
import { reload } from './lazyPart';

/** How long to wait between two looks, in milliseconds. */
const PAUSE = 60_000;

/** The file the app starts with, from the HTML of the site. Every update gives it a new name. */
export const appFile = (html: string): string | null => /<script[^>]*\ssrc="(\/assets\/[^"]+\.js)"/.exec(html)?.[1] ?? null;

/**
 * A tab that stays open keeps the version it started with. This looks for a newer one when someone comes back to the tab
 * or changes page, and loads it with the next change of page, when nothing half filled in can be lost.
 */
export function useNewVersion(pathname: string) {
  const outdated = useRef(false);
  const looked = useRef(Date.now());
  const page = useRef(pathname);

  useEffect(() => {
    const running = document.querySelector('script[type="module"][src^="/assets/"]')?.getAttribute('src');
    if (!running) return; // While developing there are no built files.
    const look = async () => {
      if (document.hidden || outdated.current || Date.now() - looked.current < PAUSE) return;
      looked.current = Date.now();
      try {
        const answer = await fetch('/', { cache: 'no-store' });
        const newest = answer.ok ? appFile(await answer.text()) : null;
        outdated.current = newest !== null && newest !== running;
      } catch {
        // Without a connection it looks again next time.
      }
    };
    void look();
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, [pathname]);

  useEffect(() => {
    if (page.current === pathname) return;
    page.current = pathname;
    if (outdated.current && reload()) outdated.current = false;
  }, [pathname]);
}
