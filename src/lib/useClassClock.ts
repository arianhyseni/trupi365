import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Segment } from './aerobics';
import { Beat } from './beat';
import { loadKit, type Kit } from './sounds';

const LONGEST_TICK = 5;

/** How far a class went. */
interface ClassState {
  elapsed: number;
  done: Partial<Record<Segment['part'], number>>;
  moved: [string, number][];
}

/** Runs through the class in real time. With `atOnce` it starts by itself, so open it with a tap or the browser stays silent. `from` is where an open class was left. */
export function useClassClock(segments: Segment[], sound: Kit | null, { atOnce = false, from }: { atOnce?: boolean; from?: ClassState | null } = {}) {
  const [elapsed, setElapsed] = useState(from?.elapsed ?? 0);
  const [running, setRunning] = useState(atOnce);
  const beat = useRef<Beat>(null);
  const total = useMemo(() => segments.reduce((sum, s) => sum + s.seconds, 0), [segments]);
  /** Seconds really done in each part. Skipping adds nothing. */
  const done = useRef<Partial<Record<Segment['part'], number>>>({ ...from?.done });
  /** The same for each exercise, without the warm-up. */
  const moved = useRef(new Map<string, number>(from?.moved));
  const position = useRef(from?.elapsed ?? 0);

  useEffect(() => {
    if (!running) return;
    const player = (beat.current ??= new Beat());
    if (sound) void player.start(position.current, sound);
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      const seconds = (now - last) / 1000;
      last = now;
      // The device slept, so the member was not training.
      if (seconds > LONGEST_TICK) return setRunning(false);
      const { part, id } = segmentAt(segments, position.current).segment;
      done.current[part] = (done.current[part] ?? 0) + seconds;
      if (id && part !== 'warmUp') moved.current.set(id, (moved.current.get(id) ?? 0) + seconds);
      position.current = Math.min(total, position.current + seconds);
      setElapsed(position.current);
      if (position.current >= total) setRunning(false);
      else if (sound) player.plan(segments, position.current);
    };
    const timer = setInterval(tick, 40);
    return () => { clearInterval(timer); player.stop(); };
  }, [running, sound, segments, total]);

  // Ready before the member starts, so the first beat is not missed.
  useEffect(() => { if (sound) loadKit(sound).catch(() => {}); }, [sound]);
  useEffect(() => () => { beat.current?.close(); beat.current = null; }, []);

  const jump = useCallback((to: number) => {
    position.current = to;
    setElapsed(to);
    if (sound && running) void beat.current?.start(to, sound);
  }, [sound, running]);
  return { elapsed, running, setRunning, jump, done, moved, finished: elapsed >= total, total };
}

export function segmentAt(segments: Segment[], elapsed: number): { index: number; start: number; segment: Segment } {
  let start = 0;
  for (let index = 0; index < segments.length; index++) {
    const segment = segments[index];
    if (elapsed < start + segment.seconds || index === segments.length - 1) return { index, start, segment };
    start += segment.seconds;
  }
  throw new Error('A class without segments');
}
