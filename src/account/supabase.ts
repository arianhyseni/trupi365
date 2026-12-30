import { createClient, isAuthApiError } from '@supabase/supabase-js';
import { inApp } from '../lib/app';
import { databaseUrl, publishableKey } from './database';
import { phoneFetch, phoneStorage } from './offline';
import { forget, mayChange } from './remembered';

const ask: typeof fetch = inApp ? phoneFetch : (input, init) => fetch(input, init);

export const supabase = createClient(databaseUrl, publishableKey, {
  ...(inApp && { auth: { storage: phoneStorage } }),
  global: {
    fetch: async (input, init) => {
      const changing = mayChange(input instanceof Request ? input.url : String(input), init?.method);
      if (changing) forget();
      const answer = await ask(input, init).finally(() => { if (changing) forget(); });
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
