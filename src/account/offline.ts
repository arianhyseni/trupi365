import { databaseUrl, publishableKey } from './database';

// Lets the phone app open and work without internet. The website never uses this, because a computer may be shared.

const CACHE = 'trupi365:pa-internet';
/** With a copy at hand, nobody waits longer than this for a slow connection, in milliseconds. */
const PATIENCE = 8000;
const PROBE_PATIENCE = 5000;
/** After a failure, the copies are used for this long before the next try. */
const PAUSE = 15_000;
/** Supabase renews a session that ends within this time. */
const MARGIN = 90_000;

let failedAt = 0;
let workedAt = 0;
const listeners = new Set<() => void>();

const isDown = () => !navigator.onLine || Date.now() - failedAt < PAUSE;

/** True from the first failure until something answers again. */
export const isOffline = () => !navigator.onLine || failedAt > 0;

export function onConnection(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

function mark(works: boolean) {
  const before = failedAt > 0;
  if (works) workedAt = Date.now();
  failedAt = works ? 0 : Date.now();
  if (before === works) listeners.forEach((listener) => listener());
}

let probe: Promise<boolean> | null = null;

/** Whether the database answers. A phone can be on the Wi-Fi of a gym that has no internet behind it. */
export function reachable(): Promise<boolean> {
  if (!navigator.onLine) return Promise.resolve(false);
  if (Date.now() - workedAt < PAUSE && !failedAt) return Promise.resolve(true);
  probe ??= fetch(`${databaseUrl}/auth/v1/health`, { headers: { apikey: publishableKey }, cache: 'no-store', signal: AbortSignal.timeout(PROBE_PATIENCE) })
    .then(() => true, () => false)
    .then((works) => { mark(works); return works; })
    .finally(() => { probe = null; });
  return probe;
}

const memberIn = (headers: Headers): string => {
  try {
    const payload = headers.get('Authorization')!.split('.')[1].replaceAll('-', '+').replaceAll('_', '/');
    return JSON.parse(atob(payload)).sub ?? '';
  } catch {
    return ''; // Visitors have no token.
  }
};

/** Where the copy of an answer lies. Null for what is never copied: everything that changes something. */
export function copyKey(url: string, method: string, headers: Headers): string | null {
  const { pathname } = new URL(url);
  const reads = pathname.startsWith('/rest/v1/') && (method === 'GET' || pathname === '/rest/v1/rpc/program_changes');
  return reads ? `https://trupi365.com/pa-internet/${memberIn(headers)}/${encodeURIComponent(url)}` : null;
}

const copyOf = (key: string) => caches.open(CACHE).then((cache) => cache.match(key)).catch(() => undefined);

async function keepCopy(key: string, text: string) {
  try {
    await (await caches.open(CACHE)).put(key, new Response(text, { headers: { 'Content-Type': 'application/json' } }));
  } catch {
    // With a full phone, the app only works with internet.
  }
}

/** The copies go when the member signs out. */
export const forgetCopies = () => caches.delete(CACHE).catch(() => false);

/** Asks the database and keeps a copy of what it reads. Without internet the copy is the answer. */
export async function phoneFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const url = input instanceof Request ? input.url : String(input);
  const method = (init.method ?? 'GET').toUpperCase();
  const key = copyKey(url, method, new Headers(init.headers));
  const copy = key ? await copyOf(key) : undefined;
  if (copy && isDown()) return copy;
  const limit = copy ? AbortSignal.timeout(PATIENCE) : null;
  const signal = limit && init.signal ? AbortSignal.any([limit, init.signal]) : limit ?? init.signal;
  try {
    const answer = await fetch(input, { ...init, signal });
    // Read here, so a connection that breaks in the middle counts too.
    const text = key && answer.ok ? await answer.text() : null;
    mark(true);
    if (!key || text === null) return answer;
    void keepCopy(key, text);
    return new Response(text, { status: answer.status, headers: answer.headers });
  } catch (error) {
    // The page itself gave up, which says nothing about the connection.
    if (init.signal?.aborted && !(init.signal.reason instanceof DOMException && init.signal.reason.name === 'TimeoutError')) throw error;
    mark(false);
    if (copy) return copy;
    throw error;
  }
}

/**
 * Where the session is kept. It ends after an hour and is then renewed over the internet. Without internet that would sign the member out of the app,
 * so meanwhile the session looks as if it still ran. The database does not fall for it, and the first answer with internet renews it.
 */
export const phoneStorage = {
  async getItem(key: string): Promise<string | null> {
    const kept = localStorage.getItem(key);
    if (!kept || !key.endsWith('-auth-token')) return kept;
    const session = JSON.parse(kept);
    if (!session?.expires_at || session.expires_at * 1000 - Date.now() > MARGIN || await reachable()) return kept;
    return JSON.stringify({ ...session, expires_at: Math.round(Date.now() / 1000) + 3600 });
  },
  setItem: (key: string, value: string) => localStorage.setItem(key, value),
  removeItem: (key: string) => localStorage.removeItem(key),
};
