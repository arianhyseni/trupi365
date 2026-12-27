import type { Tempo } from '../lib/movement';
import { t } from '../i18n';

const seconds = (down: number, hold: number, up: number, rest: number): Tempo => ({ down, hold, up, rest });
/** Movements that end where they start, such as walking, only run forwards. */
const loop = (length: number) => seconds(length, 0, 0, 0);

const lower = seconds(2.4, 0.4, 1.3, 0.6);
const lift = seconds(1.3, 0.6, 2.2, 0.5);
const still = seconds(1.7, 0.15, 1.9, 0.15);

/** How a figure moves: its speed, and the words shown on the way there and on the way back. `sharp` is explained in figures.ts. */
export const motions = {
  squat: { tempo: lower, phases: [t('Poshtë'), t('Lart')] },
  press: { tempo: lower, phases: [t('Poshtë'), t('Shtyj')] },
  down: { tempo: seconds(2.4, 0.5, 1.8, 0.5), phases: [t('Përpara'), t('Kthehu')] },
  slowdown: { tempo: seconds(3.2, 0.3, 1.6, 0.6), phases: [t('Ngadalë poshtë'), t('Kthehu')] },
  negative: { tempo: seconds(4, 0.4, 1.4, 0.5), phases: [t('Ngadalë poshtë'), t('Rifillo lart')] },
  up: { tempo: lift, phases: [t('Lart'), t('Poshtë')] },
  lift: { tempo: seconds(1.5, 0.6, 2.2, 0.7), phases: [t('Lart'), t('Poshtë')] },
  bridge: { tempo: seconds(1.2, 0.8, 2, 0.4), phases: [t('Lart'), t('Poshtë')] },
  calf: { tempo: seconds(1, 0.7, 1.8, 0.4), phases: [t('Lart'), t('Poshtë')] },
  crunch: { tempo: seconds(1.2, 0.6, 1.9, 0.4), phases: [t('Mblidhu'), t('Lësho')] },
  bend: { tempo: lift, phases: [t('Përkul'), t('Lësho')] },
  push: { tempo: lift, phases: [t('Shtyj'), t('Lësho')] },
  pushdown: { tempo: lift, phases: [t('Shtyj poshtë'), t('Lësho')] },
  kick: { tempo: lift, phases: [t('Shtyj'), t('Kthehu')] },
  pull: { tempo: lift, phases: [t('Tërhiq'), t('Lësho')] },
  chop: { tempo: seconds(1.2, 0.4, 2, 0.4), phases: [t('Tërhiq'), t('Kthehu')] },
  open: { tempo: lift, phases: [t('Hap'), t('Mblidh')] },
  close: { tempo: lift, phases: [t('Mblidh'), t('Hap')] },
  back: { tempo: seconds(1.9, 0.3, 1.4, 0.6), phases: [t('Prapa'), t('Kthehu')] },
  forward: { tempo: seconds(1.9, 0.3, 1.4, 0.6), phases: [t('Përpara'), t('Kthehu')] },
  sit: { tempo: seconds(1.6, 4, 1.4, 0.5), phases: [t('Ulu dhe mbaje'), t('Lart')] },
  hold: { tempo: still, phases: [t('Mbaje'), t('Mbaje')] },
  hold2: { tempo: seconds(1.2, 2.4, 1.6, 0.5), phases: [t('Lart dhe mbaje'), t('Poshtë')] },
  twist: { tempo: seconds(1.1, 0.2, 1.1, 0.2), phases: [t('Ndërro'), t('Ndërro')] },
  swing: { tempo: seconds(1.6, 0.3, 1.6, 0.3), phases: [t('Rrotullo'), t('Rrotullo')] },
  switch: { tempo: seconds(1.1, 0.25, 1.1, 0.25), phases: [t('Ndërro'), t('Ndërro')] },
  side: { tempo: seconds(0.9, 0.3, 0.9, 0.3), phases: [t('Kërce anash'), t('Kërce anash')] },
  quick: { tempo: seconds(0.5, 0.05, 0.5, 0.05), phases: [t('Shpejt'), t('Shpejt')] },
  jack: { tempo: seconds(0.5, 0.05, 0.5, 0.1), phases: [t('Hap'), t('Mblidh')] },
  jump: { tempo: seconds(1, 0.05, 1, 0.5), phases: [t('Kërce'), t('Zbrit butë')] },
  ballistic: { tempo: seconds(0.9, 0.1, 1, 0.2), phases: [t('Shpërthe'), t('Kthehu')] },
  olympic: { tempo: seconds(2.8, 0.7, 2.4, 0.7), phases: [t('Lart'), t('Poshtë')] },
  flow: { tempo: seconds(2, 0.2, 1.8, 0.3), phases: [t('Poshtë'), t('Kthehu')] },
  slow: { tempo: seconds(6, 0.8, 6, 0.8), phases: [t('Hap pas hapi'), t('Kthehu')] },
  leap: { tempo: loop(2.6), phases: [t('Kërce'), t('Kërce')] },
  walk: { tempo: loop(1.5), phases: [t('Ec'), t('Ec')] },
  walkOn: { tempo: loop(1.5), phases: [t('Ec'), t('Ec')], sharp: true },
  sideWalk: { tempo: loop(1.8), phases: [t('Ec'), t('Ec')], sharp: true },
  treadmill: { tempo: loop(1.2), phases: [t('Ec'), t('Ec')], sharp: true },
  pedal: { tempo: loop(1), phases: [t('Pedalo'), t('Pedalo')], sharp: true },
  climb: { tempo: loop(1.7), phases: [t('Ngjitu'), t('Ngjitu')], sharp: true },
  skip: { tempo: loop(0.62), phases: [t('Kërce'), t('Kërce')], sharp: true },
  ropes: { tempo: loop(0.7), phases: [t('Lëkund'), t('Lëkund')], sharp: true },
  rowing: { tempo: seconds(0.95, 0, 1.5, 0), phases: [t('Tërhiq'), t('Kthehu')] },
  walk4: { tempo: loop(3.6), phases: [t('Ec'), t('Ec')] },
} satisfies Record<string, { tempo: Tempo; phases: [string, string]; sharp?: boolean }>;

export type Motion = keyof typeof motions;
