import type { Tempo } from '../lib/movement';
import joints from './figureJoints.json';

const pictures = import.meta.glob<string>('../assets/figures/*.webp', { eager: true, query: '?url', import: 'default' });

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
  joints: FigureJoints;
  tempo: Tempo;
  /** Words shown on the way there and on the way back. */
  phases: [string, string];
}

const seconds = (down: number, hold: number, up: number, rest: number): Tempo => ({ down, hold, up, rest });

function figure(file: string, key: keyof typeof joints, tempo: Tempo, phases: [string, string]): Figure {
  return { sheet: pictures[`../assets/figures/${file}.webp`], still: pictures[`../assets/figures/${file}-still.webp`], joints: joints[key], tempo, phases };
}

// The first movement of a figure can be the easy half (lowering) or the hard half (lifting).
const lower = seconds(2.4, 0.4, 1.3, 0.6);
const lift = seconds(1.3, 0.6, 2.2, 0.5);

// The trainer approved the technique in December 2026, except for these, which still need that check:
// gobletSquat, overheadPress, rdl, lunge, plank.
/** Moving figures by training exercise. Exercises without one show the working muscles instead. */
export const figures: Partial<Record<string, Figure>> = {
  barbellSquat: figure('barbell-squat', 'barbellSquat', lower, ['Poshtë', 'Lart']),
  gobletSquat: figure('goblet-squat', 'gobletSquat', seconds(3, 1, 1, 1), ['Poshtë', 'Lart']),
  legPress: figure('leg-press', 'legPress', lower, ['Lësho', 'Shtyj']),
  // The same movement as the squat without a pause, held longer at the bottom.
  pauseSquat: figure('body-squat', 'bodySquat', seconds(2.4, 2, 1.3, 0.6), ['Poshtë', 'Lart']),
  chairSquat: figure('chair-squat', 'chairSquat', lower, ['Poshtë', 'Lart']),
  bodySquat: figure('body-squat', 'bodySquat', lower, ['Poshtë', 'Lart']),
  deadlift: figure('deadlift', 'deadlift', seconds(1.5, 0.6, 2.2, 0.7), ['Lart', 'Poshtë']),
  rdl: figure('rdl', 'rdl', seconds(2.4, 0.3, 1.5, 0.6), ['Poshtë', 'Lart']),
  hipThrust: figure('hip-thrust', 'hipThrust', seconds(1.2, 0.8, 2, 0.4), ['Lart', 'Poshtë']),
  singleBridge: figure('single-bridge', 'singleBridge', seconds(1.2, 0.8, 2, 0.4), ['Lart', 'Poshtë']),
  bridge: figure('bridge', 'bridge', seconds(1.2, 0.8, 2, 0.4), ['Lart', 'Poshtë']),
  splitSquat: figure('split-squat', 'splitSquat', lower, ['Poshtë', 'Lart']),
  lunge: figure('reverse-lunge', 'reverseLunge', seconds(1.9, 0.3, 1.4, 0.6), ['Prapa', 'Kthehu']),
  sideLeg: figure('side-leg', 'sideLeg', lift, ['Lart', 'Poshtë']),
  calfRaise: figure('calf-raise', 'calfRaise', seconds(1, 0.7, 1.8, 0.4), ['Lart', 'Poshtë']),
  bench: figure('bench', 'bench', lower, ['Poshtë', 'Shtyj']),
  chestMachine: figure('chest-machine', 'chestMachine', lift, ['Shtyj', 'Lësho']),
  floorPress: figure('floor-press', 'floorPress', lower, ['Poshtë', 'Shtyj']),
  pushUp: figure('push-up', 'pushUp', seconds(2, 0.3, 1.2, 0.5), ['Poshtë', 'Shtyj']),
  kneePushUp: figure('knee-push-up', 'kneePushUp', seconds(2, 0.3, 1.2, 0.5), ['Poshtë', 'Shtyj']),
  wallPushUp: figure('wall-push-up', 'wallPushUp', seconds(2, 0.3, 1.2, 0.5), ['Afrohu', 'Shtyj']),
  overheadPress: figure('overhead-press', 'overheadPress', seconds(1.5, 0.25, 1.5, 0.25), ['Majtas', 'Djathtas']),
  bandPress: figure('band-press', 'bandPress', lift, ['Shtyj', 'Lësho']),
  pullUp: figure('pull-up', 'pullUp', seconds(1.4, 0.5, 2.4, 0.6), ['Lart', 'Poshtë']),
  latPulldown: figure('lat-pulldown', 'latPulldown', lift, ['Tërhiq', 'Lësho']),
  barbellRow: figure('barbell-row', 'barbellRow', lift, ['Tërhiq', 'Lësho']),
  cableRow: figure('cable-row', 'cableRow', seconds(1.2, 0.6, 2.2, 0.4), ['Tërhiq', 'Lësho']),
  dumbbellRow: figure('dumbbell-row', 'dumbbellRow', lift, ['Tërhiq', 'Lësho']),
  bandRow: figure('band-row', 'bandRow', lift, ['Tërhiq', 'Lësho']),
  bandApart: figure('band-apart', 'bandApart', lift, ['Hap', 'Mblidh']),
  proneRaise: figure('prone-raise', 'proneRaise', seconds(1.1, 0.8, 1.6, 0.4), ['Lart', 'Poshtë']),
  curl: figure('curl', 'curl', lift, ['Lart', 'Poshtë']),
  triceps: figure('triceps', 'triceps', lift, ['Shtyj', 'Lësho']),
  plank: figure('plank', 'plank', seconds(1.7, 0.15, 1.9, 0.15), ['Mbaje', 'Mbaje']),
  sidePlank: figure('side-plank', 'sidePlank', seconds(1.7, 0.15, 1.9, 0.15), ['Mbaje', 'Mbaje']),
  deadBug: figure('dead-bug', 'deadBug', seconds(3.4, 0.5, 3.4, 0.5), ['Ndërro', 'Ndërro']),
  birdDog: figure('bird-dog', 'birdDog', seconds(3.4, 0.5, 3.4, 0.5), ['Ndërro', 'Ndërro']),
};

/** The figures are drawn in this color, the one for fitness. */
export const FIGURE_HUE = 240;
