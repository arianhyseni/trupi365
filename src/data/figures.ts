import type { Tempo } from '../lib/movement';
import { t } from '../i18n';
import { slugOf } from '../lib/text';
import { extraFigures, moreExercises, type MoreExercise } from './moreExercises';
import { firstHalves, inRhythm, type Half } from './liftRhythm';
import { landings } from './landing';
import { motions } from './motions';

// The still pictures are AVIF, and older browsers get the WebP file beside them (src/lib/pictureFallback.ts).
// Without "no-inline", small pictures would end up inside the code.
const stills = import.meta.glob<string>('../assets/figures/*-still.avif', { eager: true, query: '?url&no-inline', import: 'default' });
// The moving ones are WebP: as lighter AVIF, the brightness of every frame was a little different, and the figures flickered.
const sheets = import.meta.glob<string>(['../assets/figures/*.webp', '!../assets/figures/*-still.webp'], { eager: true, query: '?url&no-inline', import: 'default' });
// The joints of a figure are loaded together with its moving picture.
const jointFiles = import.meta.glob<FigureJoints>('../assets/figures/*.json', { import: 'default' });

/** Joint numbers, near side first: shoulder, elbow, wrist, hip, knee, ankle, then the same for the far side. */
export interface FigureJoints {
  lines: number[][];
  /** Lines on the far side of the body, drawn thinner. */
  farLines: number[][];
  /** Angles to mark: the joint, then the two joints it opens towards. */
  arcs: number[][];
  /** x and y of every joint, for each frame. */
  frames: number[][];
}

export interface Figure {
  /** All frames in one picture, from the start position to the end of the movement, in rows of 8. */
  sheet: string;
  still: string;
  loadJoints: () => Promise<FigureJoints>;
  tempo: Tempo;
  /** Words shown on the way there and on the way back. */
  phases: [string, string];
  /** Fast movements across the picture: whole frames only, because two frames blended show the body twice. */
  sharp?: boolean;
  /** Exercises lifted with a weight: what the way there is. They move in the rhythm of liftRhythm.ts. */
  first?: Half;
  /** Jumps that show how to land. */
  lands?: boolean;
}

const seconds = (down: number, hold: number, up: number, rest: number): Tempo => ({ down, hold, up, rest });

export function figure(file: string, tempo: Tempo, phases: [string, string]): Figure {
  const path = `../assets/figures/${file}`;
  return { sheet: sheets[`${path}.webp`], still: stills[`${path}-still.avif`], loadJoints: jointFiles[`${path}.json`], tempo, phases };
}

// The first movement of a figure can be the easy half (lowering) or the hard half (lifting).
const lower = seconds(2.4, 0.4, 1.3, 0.6);
const lift = seconds(1.3, 0.6, 2.2, 0.5);

// A stretch is held, so the figure stays there most of the time.
const stretch = seconds(2, 7, 1.6, 0.6);
const held: [string, string] = [t('Mbaje'), t('Kthehu')];

const withMotion = (file: string, { tempo, phases, ...rest }: (typeof motions)[keyof typeof motions]): Figure => ({ ...figure(file, tempo, phases), ...rest });

const fromLibrary = Object.fromEntries(Object.entries<MoreExercise>(moreExercises).map(([id, { english, motion }]) => {
  return [id, withMotion(slugOf(english), motions[motion])];
}));

// The trainer approved the technique of the program figures in December 2026.
// Of the ones from moreExercises.ts, only the last 31 have had that check.
const all: Partial<Record<string, Figure>> = {
  ...fromLibrary,
  ...Object.fromEntries(Object.entries(extraFigures).map(([id, [file, motion]]) => [id, withMotion(file, motions[motion])])),
  barbellSquat: figure('barbell-squat', lower, [t('Poshtë'), t('Lart')]),
  gobletSquat: figure('goblet-squat', seconds(3, 1, 1, 1), [t('Poshtë'), t('Lart')]),
  legPress: figure('leg-press', lower, [t('Lësho'), t('Shtyj')]),
  // The same movement as the squat without a pause, held longer at the bottom.
  pauseSquat: figure('body-squat', seconds(2.4, 2, 1.3, 0.6), [t('Poshtë'), t('Lart')]),
  chairSquat: figure('chair-squat', lower, [t('Poshtë'), t('Lart')]),
  bodySquat: figure('body-squat', lower, [t('Poshtë'), t('Lart')]),
  deadlift: figure('deadlift', seconds(1.5, 0.6, 2.2, 0.7), [t('Lart'), t('Poshtë')]),
  rdl: figure('rdl', seconds(2.4, 0.3, 1.5, 0.6), [t('Poshtë'), t('Lart')]),
  hipThrust: figure('hip-thrust', seconds(1.2, 0.8, 2, 0.4), [t('Lart'), t('Poshtë')]),
  singleBridge: figure('single-bridge', seconds(1.2, 0.8, 2, 0.4), [t('Lart'), t('Poshtë')]),
  bridge: figure('bridge', seconds(1.2, 0.8, 2, 0.4), [t('Lart'), t('Poshtë')]),
  splitSquat: figure('split-squat', lower, [t('Poshtë'), t('Lart')]),
  lunge: figure('reverse-lunge', seconds(1.9, 0.3, 1.4, 0.6), [t('Prapa'), t('Kthehu')]),
  sideLeg: figure('side-leg', lift, [t('Lart'), t('Poshtë')]),
  calfRaise: figure('calf-raise', seconds(1, 0.7, 1.8, 0.4), [t('Lart'), t('Poshtë')]),
  bench: figure('bench', lower, [t('Poshtë'), t('Shtyj')]),
  chestMachine: figure('chest-machine', lift, [t('Shtyj'), t('Lësho')]),
  floorPress: figure('floor-press', lower, [t('Poshtë'), t('Shtyj')]),
  pushUp: figure('push-up', seconds(2, 0.3, 1.2, 0.5), [t('Poshtë'), t('Shtyj')]),
  kneePushUp: figure('knee-push-up', seconds(2, 0.3, 1.2, 0.5), [t('Poshtë'), t('Shtyj')]),
  wallPushUp: figure('wall-push-up', seconds(2, 0.3, 1.2, 0.5), [t('Afrohu'), t('Shtyj')]),
  overheadPress: figure('overhead-press', lift, [t('Shtyj'), t('Lësho')]),
  bandPress: figure('band-press', lift, [t('Shtyj'), t('Lësho')]),
  pullUp: figure('pull-up', seconds(1.4, 0.5, 2.4, 0.6), [t('Lart'), t('Poshtë')]),
  latPulldown: figure('lat-pulldown', lift, [t('Tërhiq'), t('Lësho')]),
  barbellRow: figure('barbell-row', lift, [t('Tërhiq'), t('Lësho')]),
  cableRow: figure('cable-row', seconds(1.2, 0.6, 2.2, 0.4), [t('Tërhiq'), t('Lësho')]),
  dumbbellRow: figure('dumbbell-row', lift, [t('Tërhiq'), t('Lësho')]),
  bandRow: figure('band-row', lift, [t('Tërhiq'), t('Lësho')]),
  bandApart: figure('band-apart', lift, [t('Hap'), t('Mblidh')]),
  proneRaise: figure('prone-raise', seconds(1.1, 0.8, 1.6, 0.4), [t('Lart'), t('Poshtë')]),
  curl: figure('curl', lift, [t('Lart'), t('Poshtë')]),
  triceps: figure('triceps', lift, [t('Shtyj'), t('Lësho')]),
  plank: figure('plank', seconds(1.7, 0.15, 1.9, 0.15), [t('Mbaje'), t('Mbaje')]),
  sidePlank: figure('side-plank', seconds(1.7, 0.15, 1.9, 0.15), [t('Mbaje'), t('Mbaje')]),
  deadBug: figure('dead-bug', seconds(3.4, 0.5, 3.4, 0.5), [t('Ndërro'), t('Ndërro')]),
  birdDog: figure('bird-dog', seconds(3.4, 0.5, 3.4, 0.5), [t('Ndërro'), t('Ndërro')]),
  // Before and after a workout, see warmUpCoolDown.ts. The trainer has not checked these figures yet.
  halfSquat: figure('half-squat', seconds(1.9, 0.3, 1.5, 0.4), [t('Poshtë'), t('Lart')]),
  hipHinge: figure('hip-hinge', seconds(2.1, 0.3, 1.6, 0.4), [t('Poshtë'), t('Lart')]),
  legSwing: figure('leg-swing', seconds(1.1, 0.05, 1.1, 0.05), [t('Përpara'), t('Prapa')]),
  // These go round, so there is no way back.
  armCircles: { ...figure('arm-circles', seconds(3.6, 0, 0, 0), [t('Përpara'), t('Përpara')]), sharp: true },
  armCirclesBack: { ...figure('arm-circles', seconds(0, 0, 3.6, 0), [t('Prapa'), t('Prapa')]), sharp: true },
  armOpening: figure('arm-opening', seconds(1.4, 0.2, 1.4, 0.2), [t('Mblidh'), t('Hap')]),
  trunkRotation: figure('trunk-rotation', seconds(1.7, 0.1, 1.7, 0.1), [t('Rrotullohu'), t('Rrotullohu')]),
  stretchQuadriceps: figure('stretch-quadriceps', stretch, held),
  stretchHamstring: figure('stretch-hamstring', stretch, held),
  stretchGluteal: figure('stretch-gluteal', stretch, held),
  stretchCalf: figure('stretch-calf', stretch, held),
  stretchHipFlexor: figure('stretch-hip-flexor', stretch, held),
  stretchChest: figure('stretch-chest', stretch, held),
  stretchBack: figure('stretch-back', stretch, held),
  stretchShoulder: figure('stretch-shoulder', stretch, held),
  stretchTriceps: figure('stretch-triceps', stretch, held),
  // The step from aerobics, faster. It goes round, so there is no way back.
  march: { ...figure('aerobics-march', seconds(0.8, 0, 0, 0), [t('Me ritëm'), t('Me ritëm')]), sharp: true },
};

/** Moving figures by exercise. Exercises without one show the working muscles instead. */
export const figures: typeof all = Object.fromEntries(Object.entries(all).map(([id, it]) => {
  const first = firstHalves[id];
  if (it && landings.includes(id)) return [id, { ...it, lands: true }];
  return [id, it && first ? { ...it, first, tempo: inRhythm(it.tempo, first) } : it];
}));

/** The figures are drawn in this color, the one for fitness. */
export const FIGURE_HUE = 240;
