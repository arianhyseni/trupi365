import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';
import { errorMessage } from './messages';
import { forget, loadAndKeep, recall } from './remembered';
import { onRestored } from './undo';

/** Loads something of the signed-in member. With `remembered`, it starts with what the last page knew. Pages with a form must not use that. */
export function useMine<T>(name: string, load: (userId: string) => Promise<T>, remembered: boolean) {
  const userId = useAuth().user?.id;
  const [value, setValue] = useState<T | null>(() => (remembered ? recall<T>(name, userId) : null));
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!userId) return;
    try {
      setValue(await loadAndKeep(name, userId, () => load(userId)));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [userId, name, load]);

  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => onRestored(() => { forget(); void reload(); }), [reload]);

  return { value, error, reload };
}
