import { useLayoutEffect } from 'react';

/** Goes to the top when a page shows something new in place of what was there, for example the last question of a workout. */
export function useTopOfPage(shown: unknown) {
  useLayoutEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [shown]);
}
