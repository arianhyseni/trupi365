import { useEffect, useState } from 'react';
import type { AdminRole } from '../admin/data';
import { useAuth } from './AuthProvider';
import { inApp } from '../lib/app';
import { supabase } from './supabase';

let known: { userId: string; role: Promise<AdminRole | null> } | null = null;

async function load(): Promise<AdminRole | null> {
  const { data, error } = await supabase.rpc('my_admin_account');
  if (error) throw error;
  return data as AdminRole | null;
}

/** The admin role of the signed-in member, also before they entered the code from the phone. Undefined while it loads, null for everyone else, and in the phone app, which has no admin panel. */
export function useAdminRole(): AdminRole | null | undefined {
  const { status, user } = useAuth();
  const userId = user?.id;
  const [found, setFound] = useState<{ userId: string; role: AdminRole | null } | null>(null);

  useEffect(() => {
    if (!userId || inApp) return;
    let current = true;
    if (known?.userId !== userId) known = { userId, role: load() };
    known.role.then(
      (role) => { if (current) setFound({ userId, role }); },
      // Asked again on the next page. Until then the member sees the normal site.
      () => { known = null; if (current) setFound({ userId, role: null }); },
    );
    return () => { current = false; };
  }, [userId]);

  if (status === 'out' || inApp) return null;
  return found?.userId === userId ? found?.role : undefined;
}
