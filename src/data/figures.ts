import type { Tempo } from '../lib/movement';
import { plain } from '../lib/text';
import { extraFigures, moreExercises, type MoreExercise } from './moreExercises';
import { motions } from './motions';

const pictures = import.meta.glob<string>('../assets/figures/*.webp', { eager: true, query: '?url', import: 'default' });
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
}

const seconds = (down: number, hold: number, up: number, rest: number): Tempo => ({ down, hold, up, rest });

function figure(file: string, tempo: Tempo, phases: [string, string]): Figure {
  const path = `../assets/figures/${file}`;
  return { sheet: pictures[`${path}.webp`], still: pictures[`${path}-still.webp`], loadJoints: jointFiles[`${path}.json`], tempo, phases };
}

// The first movement of a figure can be the easy half (lowering) or the hard half (lifting).
const lower = seconds(2.4, 0.4, 1.3, 0.6);
const lift = seconds(1.3, 0.6, 2.2, 0.5);

const withMotion = (file: string, { tempo, phases }: (typeof motions)[keyof typeof motions]) => figure(file, tempo, phases);

const fromLibrary = Object.fromEntries(Object.entries<MoreExercise>(moreExercises).map(([id, { english, motion }]) => {
  const file = plain(english).replace(/'/g, '').replace(/[^a-z0-9]+/g, '-');
  return [id, withMotion(file, motions[motion])];
}));

// The trainer approved the technique of the program figures in December 2026.
// The ones from moreExercises.ts still need that check.
/** Moving figures by exercise. Exercises without one show the working muscles instead. */
export const figures: Partial<Record<string, Figure>> = {
  ...fromLibrary,
  ...Object.fromEntries(Object.entries(extraFigures).map(([id, [file, motion]]) => [id, withMotion(file, motions[motion])])),
  barbellSquat: figure('barbell-squat', lower, ['Poshtë', 'Lart']),
  gobletSquat: figure('goblet-squat', seconds(3, 1, 1, 1), ['Poshtë', 'Lart']),
  legPress: figure('leg-press', lower, ['Lësho', 'Shtyj']),
  // The same movement as the squat without a pause, held longer at the bottom.
  pauseSquat: figure('body-squat', seconds(2.4, 2, 1.3, 0.6), ['Poshtë', 'Lart']),
  chairSquat: figure('chair-squat', lower, ['Poshtë', 'Lart']),
  bodySquat: figure('body-squat', lower, ['Poshtë', 'Lart']),
  deadlift: figure('deadlift', seconds(1.5, 0.6, 2.2, 0.7), ['Lart', 'Poshtë']),
  rdl: figure('rdl', seconds(2.4, 0.3, 1.5, 0.6), ['Poshtë', 'Lart']),
  hipThrust: figure('hip-thrust', seconds(1.2, 0.8, 2, 0.4), ['Lart', 'Poshtë']),
  singleBridge: figure('single-bridge', seconds(1.2, 0.8, 2, 0.4), ['Lart', 'Poshtë']),
  bridge: figure('bridge', seconds(1.2, 0.8, 2, 0.4), ['Lart', 'Poshtë']),
  splitSquat: figure('split-squat', lower, ['Poshtë', 'Lart']),
  lunge: figure('reverse-lunge', seconds(1.9, 0.3, 1.4, 0.6), ['Prapa', 'Kthehu']),
  sideLeg: figure('side-leg', lift, ['Lart', 'Poshtë']),
  calfRaise: figure('calf-raise', seconds(1, 0.7, 1.8, 0.4), ['Lart', 'Poshtë']),
  bench: figure('bench', lower, ['Poshtë', 'Shtyj']),
  chestMachine: figure('chest-machine', lift, ['Shtyj', 'Lësho']),
  floorPress: figure('floor-press', lower, ['Poshtë', 'Shtyj']),
  pushUp: figure('push-up', seconds(2, 0.3, 1.2, 0.5), ['Poshtë', 'Shtyj']),
  kneePushUp: figure('knee-push-up', seconds(2, 0.3, 1.2, 0.5), ['Poshtë', 'Shtyj']),
  wallPushUp: figure('wall-push-up', seconds(2, 0.3, 1.2, 0.5), ['Afrohu', 'Shtyj']),
  overheadPress: figure('overhead-press', lift, ['Shtyj', 'Lësho']),
  bandPress: figure('band-press', lift, ['Shtyj', 'Lësho']),
  pullUp: figure('pull-up', seconds(1.4, 0.5, 2.4, 0.6), ['Lart', 'Poshtë']),
  latPulldown: figure('lat-pulldown', lift, ['Tërhiq', 'Lësho']),
  barbellRow: figure('barbell-row', lift, ['Tërhiq', 'Lësho']),
  cableRow: figure('cable-row', seconds(1.2, 0.6, 2.2, 0.4), ['Tërhiq', 'Lësho']),
  dumbbellRow: figure('dumbbell-row', lift, ['Tërhiq', 'Lësho']),
  bandRow: figure('band-row', lift, ['Tërhiq', 'Lësho']),
  bandApart: figure('band-apart', lift, ['Hap', 'Mblidh']),
  proneRaise: figure('prone-raise', seconds(1.1, 0.8, 1.6, 0.4), ['Lart', 'Poshtë']),
  curl: figure('curl', lift, ['Lart', 'Poshtë']),
  triceps: figure('triceps', lift, ['Shtyj', 'Lësho']),
  plank: figure('plank', seconds(1.7, 0.15, 1.9, 0.15), ['Mbaje', 'Mbaje']),
  sidePlank: figure('side-plank', seconds(1.7, 0.15, 1.9, 0.15), ['Mbaje', 'Mbaje']),
  deadBug: figure('dead-bug', seconds(3.4, 0.5, 3.4, 0.5), ['Ndërro', 'Ndërro']),
  birdDog: figure('bird-dog', seconds(3.4, 0.5, 3.4, 0.5), ['Ndërro', 'Ndërro']),
};

/** The figures are drawn in this color, the one for fitness. */
export const FIGURE_HUE = 240;
