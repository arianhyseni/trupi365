import type { User } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { lang } from '../i18n';
import { supabase } from './supabase';
import { t } from '../i18n';

type Auth = { status: 'loading' | 'out'; user: null } | { status: 'in'; user: User };

const AuthContext = createContext<Auth>({ status: 'loading', user: null });

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<Auth>({ status: 'loading', user: null });

  useEffect(() => {
    // Fires once with the saved session, then on every sign-in and sign-out.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuth(session ? { status: 'in', user: session.user } : { status: 'out', user: null });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Our emails follow the language the member last used. The account keeps it, and without one they are in Albanian.
  const userId = auth.user?.id;
  const known = auth.user?.user_metadata.lang ?? 'sq';
  useEffect(() => {
    // When it fails, the next visit tries again.
    if (userId && known !== lang) supabase.auth.updateUser({ data: { lang } }).catch(() => {});
  }, [userId]);

  return <AuthContext value={auth}>{children}</AuthContext>;
}

/** Sends visitors to the sign-in page, and back again afterwards. */
export function MembersOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const { pathname, hash } = useLocation();
  if (status === 'loading') return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (status === 'out') return <Navigate to="/hyr" replace state={{ from: pathname, linkFailed: hash.includes('error') }} />;
  return children;
}
