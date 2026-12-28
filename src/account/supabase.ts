import { createClient, isAuthApiError } from '@supabase/supabase-js';
import { databaseUrl, publishableKey } from './database';

export const supabase = createClient(databaseUrl, publishableKey, {
  global: {
    fetch: async (input, init) => {
      const answer = await fetch(input, init);
      if (answer.status === 403 && (await answer.clone().text()).includes('"second_step"')) void askAgain();
      return answer;
    },
  },
});

/** The second step was turned on elsewhere, which ended the session here. Members sign in again, with the code. */
async function askAgain() {
  const { error } = await supabase.auth.refreshSession();
  if (isAuthApiError(error)) await supabase.auth.signOut({ scope: 'local' });
}

/** Whether this browser holds a session. It may have ended meanwhile, so useAuth has the last word. */
export function hasSavedSession(): boolean {
  try {
    return Object.keys(localStorage).some((key) => /^sb-.+-auth-token$/.test(key));
  } catch {
    return false; // The browser blocks storage, so nothing is saved.
  }
}
