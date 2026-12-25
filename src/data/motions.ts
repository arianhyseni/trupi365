import type { Tempo } from '../lib/movement';

const seconds = (down: number, hold: number, up: number, rest: number): Tempo => ({ down, hold, up, rest });
/** Movements that end where they start, such as walking, only run forwards. */
const loop = (length: number) => seconds(length, 0, 0, 0);

const lower = seconds(2.4, 0.4, 1.3, 0.6);
const lift = seconds(1.3, 0.6, 2.2, 0.5);
const still = seconds(1.7, 0.15, 1.9, 0.15);

/** How a figure moves: its speed, and the words shown on the way there and on the way back. */
export const motions = {
  squat: { tempo: lower, phases: ['Poshtë', 'Lart'] },
  press: { tempo: lower, phases: ['Poshtë', 'Shtyj'] },
  down: { tempo: seconds(2.4, 0.5, 1.8, 0.5), phases: ['Përpara', 'Kthehu'] },
  slowdown: { tempo: seconds(3.2, 0.3, 1.6, 0.6), phases: ['Ngadalë poshtë', 'Kthehu'] },
  negative: { tempo: seconds(4, 0.4, 1.4, 0.5), phases: ['Ngadalë poshtë', 'Rifillo lart'] },
  up: { tempo: lift, phases: ['Lart', 'Poshtë'] },
  lift: { tempo: seconds(1.5, 0.6, 2.2, 0.7), phases: ['Lart', 'Poshtë'] },
  bridge: { tempo: seconds(1.2, 0.8, 2, 0.4), phases: ['Lart', 'Poshtë'] },
  calf: { tempo: seconds(1, 0.7, 1.8, 0.4), phases: ['Lart', 'Poshtë'] },
  crunch: { tempo: seconds(1.2, 0.6, 1.9, 0.4), phases: ['Mblidhu', 'Lësho'] },
  bend: { tempo: lift, phases: ['Përkul', 'Lësho'] },
  push: { tempo: lift, phases: ['Shtyj', 'Lësho'] },
  pushdown: { tempo: lift, phases: ['Shtyj poshtë', 'Lësho'] },
  kick: { tempo: lift, phases: ['Shtyj', 'Kthehu'] },
  pull: { tempo: lift, phases: ['Tërhiq', 'Lësho'] },
  chop: { tempo: seconds(1.2, 0.4, 2, 0.4), phases: ['Tërhiq', 'Kthehu'] },
  open: { tempo: lift, phases: ['Hap', 'Mblidh'] },
  close: { tempo: lift, phases: ['Mblidh', 'Hap'] },
  back: { tempo: seconds(1.9, 0.3, 1.4, 0.6), phases: ['Prapa', 'Kthehu'] },
  forward: { tempo: seconds(1.9, 0.3, 1.4, 0.6), phases: ['Përpara', 'Kthehu'] },
  sit: { tempo: seconds(1.6, 4, 1.4, 0.5), phases: ['Ulu dhe mbaje', 'Lart'] },
  hold: { tempo: still, phases: ['Mbaje', 'Mbaje'] },
  hold2: { tempo: seconds(1.2, 2.4, 1.6, 0.5), phases: ['Lart dhe mbaje', 'Poshtë'] },
  twist: { tempo: seconds(1.1, 0.2, 1.1, 0.2), phases: ['Ndërro', 'Ndërro'] },
  swing: { tempo: seconds(1.6, 0.3, 1.6, 0.3), phases: ['Rrotullo', 'Rrotullo'] },
  switch: { tempo: seconds(1.1, 0.25, 1.1, 0.25), phases: ['Ndërro', 'Ndërro'] },
  side: { tempo: seconds(0.9, 0.3, 0.9, 0.3), phases: ['Kërce anash', 'Kërce anash'] },
  quick: { tempo: seconds(0.5, 0.05, 0.5, 0.05), phases: ['Shpejt', 'Shpejt'] },
  jack: { tempo: seconds(0.5, 0.05, 0.5, 0.1), phases: ['Hap', 'Mblidh'] },
  jump: { tempo: seconds(1, 0.05, 1, 0.5), phases: ['Kërce', 'Zbrit butë'] },
  ballistic: { tempo: seconds(0.9, 0.1, 1, 0.2), phases: ['Shpërthe', 'Kthehu'] },
  olympic: { tempo: seconds(2.8, 0.7, 2.4, 0.7), phases: ['Lart', 'Poshtë'] },
  flow: { tempo: seconds(2, 0.2, 1.8, 0.3), phases: ['Poshtë', 'Kthehu'] },
  slow: { tempo: seconds(6, 0.8, 6, 0.8), phases: ['Hap pas hapi', 'Kthehu'] },
  leap: { tempo: loop(2.6), phases: ['Kërce', 'Kërce'] },
  walk: { tempo: loop(1.5), phases: ['Ec', 'Ec'] },
  walk4: { tempo: loop(3.6), phases: ['Ec', 'Ec'] },
} satisfies Record<string, { tempo: Tempo; phases: [string, string] }>;

export type Motion = keyof typeof motions;
