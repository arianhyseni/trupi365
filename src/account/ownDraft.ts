import { readOwnDays, type OwnDay } from '../lib/ownProgram';

const key = (userId: string) => `trupi365:programi-im:${userId}`;

/** Changes that are not saved yet stay on this device, so opening another page costs nothing. */
export function readOwnDraft(userId: string): OwnDay[] | null {
  try {
    const saved = localStorage.getItem(key(userId));
    return saved ? readOwnDays(JSON.parse(saved)) : null;
  } catch {
    return null;
  }
}

/** Pass null when the changes are saved or thrown away. */
export function keepOwnDraft(userId: string, days: OwnDay[] | null) {
  try {
    if (days) localStorage.setItem(key(userId), JSON.stringify(days));
    else localStorage.removeItem(key(userId));
  } catch {
    // Without storage the page still works, as long as it stays open.
  }
}
