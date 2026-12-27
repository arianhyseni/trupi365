import { supabase } from './supabase';
import { useSubmit } from './useSubmit';

/** Signs out on this device only. */
export function useSignOut() {
  const { busy, error, submit } = useSubmit(async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  });
  return { busy, error, signOut: () => submit() };
}
