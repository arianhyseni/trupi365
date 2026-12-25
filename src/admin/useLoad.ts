import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../account/messages';

/** Loads something for a page, again whenever the key changes. An older, slower answer never replaces a newer one. */
export function useLoad<T>(load: () => Promise<T>, key = '') {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const loadRef = useRef(load);
  loadRef.current = load;
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const next = await loadRef.current();
      if (mine !== latest.current) return;
      setData(next);
      setError(null);
    } catch (e) {
      if (mine === latest.current) setError(errorMessage(e));
    }
  }, []);

  useEffect(() => { reload(); }, [reload, key]);
  return { data, error, reload };
}
