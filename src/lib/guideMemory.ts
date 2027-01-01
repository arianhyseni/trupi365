/** What the member answered to the messages on "Java ime". It stays on this device. */
export interface GuideMemory {
  /** The breaks and hard days after which the member wanted the normal workout, by their last day. */
  normal?: string[];
  /** The last day a message of this kind was put away, as yyyy-mm-dd. */
  quiet?: Record<string, string>;
  /** Goals that were praised already. */
  praised?: string[];
  /** Where the member stood when this device first saw the goal. */
  goal?: GoalStart;
}

export interface GoalStart {
  /** The goal, with the weight the member aims for. */
  key: string;
  /** The weeks and weights count from this day. */
  since: string;
  /** The day of the weight note to start from. The weight itself is not kept on the device. */
  noted: string | null;
}

/** By the member number, because the rules of the program read it too. */
const key = (member: number) => `trupi365:udhezuesi:${member}`;

export function readGuide(member: number): GuideMemory {
  if (typeof localStorage === 'undefined') return {};
  try { return JSON.parse(localStorage.getItem(key(member)) ?? 'null') ?? {}; } catch { return {}; }
}

export function keepGuide(member: number, changes: GuideMemory) {
  try { localStorage.setItem(key(member), JSON.stringify({ ...readGuide(member), ...changes })); } catch { /* The message then comes back with the next visit. */ }
}

const MOST = 60;
const withOne = (list: string[] = [], one: string) => [...list.filter((o) => o !== one), one].slice(-MOST);

export const putAway = (member: number, kind: string, today: string) => keepGuide(member, { quiet: { ...readGuide(member).quiet, [kind]: today } });
export const praise = (member: number, id: string) => keepGuide(member, { praised: withOne(readGuide(member).praised, id) });
/** The normal workout after all. */
export const asUsual = (member: number, id: string) => keepGuide(member, { normal: withOne(readGuide(member).normal, id) });
