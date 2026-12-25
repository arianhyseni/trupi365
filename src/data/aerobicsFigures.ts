import { t } from '../i18n';
import { figure, type Figure } from './figures';

/** The steps are drawn for music at this many beats a minute. */
export const AEROBICS_BPM = 125;

/** A step that goes round after a number of beats. The first frame is on beat 1, and the last frame meets the first. */
const step = (file: string, beats: number): Figure => ({
  ...figure(`aerobics-${file}`, { down: (beats * 60) / AEROBICS_BPM, hold: 0, up: 0, rest: 0 }, [t('Me ritëm'), t('Me ritëm')]),
  sharp: true,
});

// Drafts: the trainer has not checked the technique yet.
/** Moving figures of the low impact aerobics steps: one foot is always on the floor. */
export const aerobicsFigures = {
  march: step('march', 2),
  stepTouch: step('step-touch', 4),
  doubleStepTouch: step('double-step-touch', 8),
  heelDig: step('heel-dig', 4),
  sideTap: step('side-tap', 4),
  mambo: step('mambo', 4),
  legCurlStep: step('leg-curl-step', 4),
  grapevine: step('grapevine', 8),
  vStep: step('v-step', 4),
  boxStep: step('box-step', 4),
  kneeLift: step('knee-lift', 4),
  lowKick: step('low-kick', 4),
};
