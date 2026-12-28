import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from './messages';
import { supabase } from './supabase';

/** Whether the member turned on the second step and this session did not enter the code yet. The database refuses it until then. */
export function owesCode({ user, access_token }: Pick<Session, 'user' | 'access_token'>): boolean {
  if (!user.factors?.some((factor) => factor.status === 'verified')) return false;
  const payload = access_token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/');
  return JSON.parse(atob(payload)).aal !== 'aal2';
}

/** Whether the member has a phone connected. Null while it loads. */
export function useSecondStep() {
  const [on, setOn] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) throw error;
      setOn(data.totp.length > 0);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return { on, error, reload };
}

export async function turnOffSecondStep() {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  for (const factor of data.all) {
    const { error } = await supabase.auth.mfa.unenroll({ factorId: factor.id });
    if (error) throw error;
  }
  // The session still says that a code is needed until it is renewed.
  await supabase.auth.refreshSession();
}
