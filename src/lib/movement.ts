/** Length of each part of one repetition, in seconds. */
export interface Tempo {
  down: number;
  hold: number;
  up: number;
  rest: number;
}

export type Phase = keyof Tempo;

export const repSeconds = (t: Tempo) => t.down + t.hold + t.up + t.rest;

/** Where a repetition is at a moment: 0 is the start position, 1 the bottom. */
export function positionAt(tempo: Tempo, time: number): { phase: Phase; depth: number } {
  const { down, hold, up } = tempo;
  if (time < down) return { phase: 'down', depth: time / down };
  if (time < down + hold) return { phase: 'hold', depth: 1 };
  if (time < down + hold + up) return { phase: 'up', depth: 1 - (time - down - hold) / up };
  return { phase: 'rest', depth: 0 };
}

/** The moment on the way down with this depth. */
export const timeForDepth = (tempo: Tempo, depth: number) => depth * tempo.down;
