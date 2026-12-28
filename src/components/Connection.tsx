import { useEffect, useSyncExternalStore } from 'react';
import { useAuth } from '../account/AuthProvider';
import { isOffline, onConnection, reachable } from '../account/offline';
import { onUnsent, readUnsent } from '../account/unsent';
import { sendUnsent } from '../account/workouts';
import { t } from '../i18n';

/** How often to look for the internet again while the app is open without it, in milliseconds. */
const PAUSE = 20_000;

/** Only in the phone app: says that there is no internet and what waits for it, and sends that as soon as there is. */
export function Connection() {
  const userId = useAuth().user?.id;
  const offline = useSyncExternalStore(onConnection, isOffline);
  const waiting = useSyncExternalStore(onUnsent, () => (userId ? readUnsent(userId).length : 0));

  useEffect(() => {
    if (!userId) return;
    const look = async () => { if (!document.hidden && (waiting || isOffline()) && (await reachable())) await sendUnsent(userId); };
    void look();
    const timer = offline || waiting ? setInterval(look, PAUSE) : undefined;
    window.addEventListener('online', look);
    document.addEventListener('visibilitychange', look);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', look);
      document.removeEventListener('visibilitychange', look);
    };
  }, [userId, offline, waiting]);

  if (!userId || (!offline && !waiting)) return null;
  return (
    <p className="connection" role="status">
      {offline && <><b>{t('Pa internet.')}</b> </>}
      {waiting ? t('Stërvitje që presin të dërgohen: {count}.', { count: waiting }) : t('Stërvitja ruhet në telefon.')}
    </p>
  );
}
