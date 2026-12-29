import { useSyncExternalStore } from 'react';
import type { Profile } from './options';

/** What the menu shows of the member: the picture, and pages that only some sports have. */
type Member = Pick<Profile, 'first_name' | 'avatar' | 'sport'>;

let known: Member | null = null;
const listeners = new Set<() => void>();

/** Called whenever a page loads the account, so the menu needs no request of its own. */
export function rememberMember(profile: Profile | null) {
  known = profile && { first_name: profile.first_name, avatar: profile.avatar, sport: profile.sport };
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** Null until a page has loaded the account. */
export const useMember = () => useSyncExternalStore(subscribe, () => known, () => null);
