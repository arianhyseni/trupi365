import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';
import { loadAccount, type Account } from './data';
import { errorMessage } from './messages';

/** Loads the signed-in member's saved answers. */
export function useAccount() {
  const userId = useAuth().user?.id;
  const [account, setAccount] = useState<Account | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setAccount(await loadAccount());
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    if (userId) reload();
  }, [userId, reload]);

  return { account, error, reload };
}
