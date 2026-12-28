import { useCallback, useEffect, useRef } from 'react';
import { Beat, type Sounding } from './beat';
import type { Kit } from './sounds';
import type { Rest } from './useRest';

/** How often the next sounds are planned, in milliseconds. */
const EVERY = 200;

/**
 * Counts the last three seconds of a rest and signals its end, also on phones that can't vibrate. `kit` is null while the sound is off.
 * Browsers allow sound only after a tap, so call `wake` whenever the member touches the page.
 */
export function useRestSound(rest: Rest | null, kit: Kit | null) {
  const beat = useRef<Beat>(null);
  useEffect(() => () => { beat.current?.close(); beat.current = null; }, []);

  const { endsAt, seconds } = rest ?? {};
  useEffect(() => {
    if (!kit || !endsAt || !seconds) return;
    const player = (beat.current ??= new Beat());
    const pieces: Sounding[] = [{ seconds, countdown: true }, { seconds: 1 }];
    const elapsed = () => seconds - (endsAt - Date.now()) / 1000;
    // Never exactly 0, because the start of a rest needs no signal.
    void player.start(Math.max(0.01, elapsed()), kit);
    const timer = setInterval(() => player.plan(pieces, elapsed()), EVERY);
    return () => {
      clearInterval(timer);
      // Someone went on earlier. After a full rest, the signal still plays.
      if (Date.now() < endsAt - 100) player.stop();
    };
  }, [endsAt, seconds, kit]);

  return useCallback(() => beat.current?.wake(), []);
}
