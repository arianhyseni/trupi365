import { createClient } from '@supabase/supabase-js';
import { databaseUrl, publishableKey } from './database';

export const supabase = createClient(databaseUrl, publishableKey);

/** Whether this browser holds a session. It may have ended meanwhile, so useAuth has the last word. */
export function hasSavedSession(): boolean {
  try {
    return Object.keys(localStorage).some((key) => /^sb-.+-auth-token$/.test(key));
  } catch {
    return false; // The browser blocks storage, so nothing is saved.
  }
}
