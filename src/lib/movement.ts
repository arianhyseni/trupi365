/** Length of each part of one repetition, in seconds. */
export interface Tempo {
  down: number;
  hold: number;
  up: number;
  rest: number;
  /** A pause on the way there, at this depth. After it the way back begins, also when the figure first stands up. */
  stop?: { at: number; seconds: number };
}

export type Phase = Exclude<keyof Tempo, 'stop'>;

export const repSeconds = (t: Tempo) => t.down + t.hold + t.up + t.rest + (t.stop?.seconds ?? 0);

/** Where a repetition is at a moment: 0 is the start position, 1 the bottom. */
export function positionAt({ stop, ...tempo }: Tempo, time: number): { phase: Phase; depth: number } {
  if (stop) {
    const begins = stop.at * tempo.down;
    if (time < begins) return positionAt(tempo, time);
    if (time < begins + stop.seconds) return { phase: 'hold', depth: stop.at };
    const { phase, depth } = positionAt(tempo, time - stop.seconds);
    return { phase: phase === 'rest' ? 'rest' : 'up', depth };
  }
  const { down, hold, up } = tempo;
  if (time < down) return { phase: 'down', depth: time / down };
  if (time < down + hold) return { phase: 'hold', depth: 1 };
  if (time < down + hold + up) return { phase: 'up', depth: 1 - (time - down - hold) / up };
  return { phase: 'rest', depth: 0 };
}

/** The moment on the way down with this depth. */
export const timeForDepth = ({ down, stop }: Tempo, depth: number) => depth * down + (stop && depth > stop.at ? stop.seconds : 0);
