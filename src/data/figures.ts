import cableRow from '../assets/figures/cable-row.webp';
import cableRowStill from '../assets/figures/cable-row-still.webp';
import gobletSquat from '../assets/figures/goblet-squat.webp';
import gobletSquatStill from '../assets/figures/goblet-squat-still.webp';
import overheadPress from '../assets/figures/overhead-press.webp';
import overheadPressStill from '../assets/figures/overhead-press-still.webp';
import plank from '../assets/figures/plank.webp';
import plankStill from '../assets/figures/plank-still.webp';
import rdl from '../assets/figures/rdl.webp';
import rdlStill from '../assets/figures/rdl-still.webp';
import reverseLunge from '../assets/figures/reverse-lunge.webp';
import reverseLungeStill from '../assets/figures/reverse-lunge-still.webp';
import type { Tempo } from '../lib/movement';
import joints from './figureJoints.json';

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

// Draft movements. Technique and tempo still need the trainer's approval.
/** Moving figures by training exercise. Exercises without one show the working muscles instead. */
export const figures: Partial<Record<string, Figure>> = {
  gobletSquat: { sheet: gobletSquat, still: gobletSquatStill, joints: joints.gobletSquat, tempo: { down: 3, hold: 1, up: 1, rest: 1 }, phases: ['Poshtë', 'Lart'] },
  overheadPress: { sheet: overheadPress, still: overheadPressStill, joints: joints.overheadPress, tempo: { down: 1.5, hold: 0.25, up: 1.5, rest: 0.25 }, phases: ['Majtas', 'Djathtas'] },
  rdl: { sheet: rdl, still: rdlStill, joints: joints.rdl, tempo: { down: 2.4, hold: 0.3, up: 1.5, rest: 0.6 }, phases: ['Poshtë', 'Lart'] },
  lunge: { sheet: reverseLunge, still: reverseLungeStill, joints: joints.reverseLunge, tempo: { down: 1.9, hold: 0.3, up: 1.4, rest: 0.6 }, phases: ['Prapa', 'Kthehu'] },
  plank: { sheet: plank, still: plankStill, joints: joints.plank, tempo: { down: 1.7, hold: 0.15, up: 1.9, rest: 0.15 }, phases: ['Mbaje', 'Mbaje'] },
  cableRow: { sheet: cableRow, still: cableRowStill, joints: joints.cableRow, tempo: { down: 1.2, hold: 0.6, up: 2.2, rest: 0.4 }, phases: ['Tërhiq', 'Lësho'] },
};

/** The figures are drawn in this color, the one for fitness. */
export const FIGURE_HUE = 240;
