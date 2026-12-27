/** A guided class that is not finished. It stays on this device, so leaving its page by mistake costs nothing. */
export interface OpenClass {
  /** The page of the class, with its choices. */
  path: string;
  /** Also the id of the saved workout, so saving again does not add the class twice. */
  id: string;
  /** The day it was started, as yyyy-mm-dd. */
  date: string;
  /** Tells whether the class is still the same one, second by second. */
  plan: string;
  elapsed: number;
  /** Seconds really done in each part, and for each exercise. */
  done: Record<string, number>;
  moved: [string, number][];
  /** The member finished it early, and only the last question is left. */
  ended: boolean;
  /** When it was last used, in milliseconds. */
  at: number;
}

/** After this long nobody goes on where they stopped. */
const LONGEST = 6 * 60 * 60 * 1000;

const key = (userId: string) => `trupi365:ora:${userId}`;

export function readOpenClass(userId: string, now = Date.now()): OpenClass | null {
  try {
    const open: OpenClass | null = JSON.parse(localStorage.getItem(key(userId)) ?? 'null');
    return open && now - open.at < LONGEST ? open : null;
  } catch {
    return null;
  }
}

/** Pass null when the class is saved or left without saving. */
export function keepOpenClass(userId: string, open: OpenClass | null) {
  try {
    if (open) localStorage.setItem(key(userId), JSON.stringify(open));
    else localStorage.removeItem(key(userId));
  } catch {
    // Without storage the class still works, as long as the page stays open.
  }
}

export const planOf = (segments: { seconds: number; id?: string }[]) => segments.map((s) => `${s.id ?? ''}${s.seconds}`).join();
