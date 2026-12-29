import type { Phase, Tempo } from '../lib/movement';
import { t } from '../i18n';

/** Seconds to stay in the landing of a jump, for members who are learning it. From an idea that the trainer accepted, so ask before changing them. */
export const landingSeconds = [3, 5] as const;

const [stay] = landingSeconds;

interface Landing {
  /** The parts of the movement in which the figure stays where it landed. */
  phases: Phase[];
  tempo: (tempo: Tempo) => Tempo;
  /** Other words for the figure than those of its motion. */
  words?: [string, string];
}

/** Jumps up that end where they start, in a squat. */
const back: Landing = { phases: ['rest'], tempo: (tempo) => ({ ...tempo, rest: stay }) };
/** Jumps that land at both ends. */
const both: Landing = { phases: ['hold', 'rest'], tempo: (tempo) => ({ ...tempo, hold: stay, rest: stay }) };

/** The jumps done one at a time. Jumping jacks, the rope, burpees and jumps in a class keep their beat, so they are left out on purpose. */
export const landings: Record<string, Landing> = {
  // The feet are on the box in the 28th of 40 frames. Then the figure stands up.
  boxJump: {
    phases: ['hold'], words: [t('Kërce'), t('Drejtohu')],
    tempo: (tempo) => ({ ...tempo, down: 1.6, hold: 0.4, up: 1.6, stop: { at: 27 / 39, seconds: stay } }),
  },
  jumpSquat: back,
  tuckJump: back,
  starJump: back,
  jumpLunge: both,
  skaterJump: both,
  broadJump: { phases: ['hold'], tempo: (tempo) => ({ ...tempo, hold: stay }) },
};
