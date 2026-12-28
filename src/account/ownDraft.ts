import { readPlan } from '../lib/ownPlan';
import { readOwnDays, type OwnDay, type OwnProgram } from '../lib/ownProgram';

/** What the member changes about a program before saving it. */
export type OwnDraft = Pick<OwnProgram, 'name' | 'folder' | 'days' | 'plan' | 'started_on'>;

/** Each program has its own changes. The one that is not saved yet keeps the key from when there was only one program. */
const key = (userId: string, id: string | null) => `trupi365:programi-im:${userId}${id ? `:${id}` : ''}`;

/** Changes that are not saved yet stay on this device, so opening another page costs nothing. */
export function readOwnDraft(userId: string, id: string | null): OwnDraft | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key(userId, id)) ?? 'null');
    if (!saved) return null;
    // Before 28 December 2026 only the days were kept.
    const { name = '', folder = '', days, plan = null, started_on = null }: Partial<OwnDraft> = Array.isArray(saved) ? { days: saved as OwnDay[] } : saved;
    return { name, folder, days: readOwnDays(days), plan: readPlan(plan), started_on };
  } catch {
    return null;
  }
}

/** Pass null when the changes are saved or thrown away. */
export function keepOwnDraft(userId: string, id: string | null, draft: OwnDraft | null) {
  try {
    if (draft) localStorage.setItem(key(userId, id), JSON.stringify(draft));
    else localStorage.removeItem(key(userId, id));
  } catch {
    // Without storage the page still works, as long as it stays open.
  }
}

/** Takes the changes of all programs off this device. */
export function forgetOwnDrafts(userId: string) {
  try {
    for (const name of Object.keys(localStorage)) if (name.startsWith(key(userId, null))) localStorage.removeItem(name);
  } catch {
    // Nothing was kept then.
  }
}
