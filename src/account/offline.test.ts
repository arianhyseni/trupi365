import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const url = 'https://db.example/rest/v1/workouts?select=id';
const token = (sub: string) => ({ Authorization: `Bearer x.${btoa(JSON.stringify({ sub }))}.x` });
let online: boolean;
let answers: () => Promise<Response>;

async function load() {
  vi.resetModules();
  return import('./offline');
}

beforeEach(() => {
  const kept = new Map<string, Response>();
  const texts = new Map<string, string>();
  online = true;
  answers = async () => Response.json([1]);
  vi.stubGlobal('navigator', { get onLine() { return online; } });
  vi.stubGlobal('caches', { open: async () => ({ match: async (k: string) => kept.get(k)?.clone(), put: async (k: string, v: Response) => { kept.set(k, v); } }), delete: async () => { kept.clear(); return true; } });
  vi.stubGlobal('localStorage', { getItem: (k: string) => texts.get(k) ?? null, setItem: (k: string, v: string) => texts.set(k, v), removeItem: (k: string) => texts.delete(k) });
  vi.stubGlobal('fetch', vi.fn(() => (online ? answers() : Promise.reject(new TypeError('Failed to fetch')))));
});
afterEach(() => vi.unstubAllGlobals());

it('answers from the copy without internet, and only for the same member', async () => {
  const { phoneFetch, isOffline } = await load();
  await phoneFetch(url, { headers: token('a') });
  await new Promise((done) => setTimeout(done));
  online = false;
  expect(await (await phoneFetch(url, { headers: token('a') })).json()).toEqual([1]);
  await expect(phoneFetch(url, { headers: token('b') })).rejects.toThrow();
  expect(isOffline()).toBe(true);
});

it('uses the copy on a Wi-Fi without internet, and the newest answer once there is one', async () => {
  const { phoneFetch } = await load();
  await phoneFetch(url);
  await new Promise((done) => setTimeout(done));
  answers = () => Promise.reject(new TypeError('Failed to fetch'));
  expect(await (await phoneFetch(url)).json()).toEqual([1]);
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 20_000);
  answers = async () => Response.json([2]);
  expect(await (await phoneFetch(url)).json()).toEqual([2]);
  vi.restoreAllMocks();
});

it('never copies errors or what changes something', async () => {
  const { copyKey, phoneFetch } = await load();
  for (const method of ['POST', 'PATCH', 'DELETE']) expect(copyKey(url, method, new Headers())).toBeNull();
  expect(copyKey('https://db.example/auth/v1/user', 'GET', new Headers())).toBeNull();
  expect(copyKey('https://db.example/rest/v1/rpc/program_changes', 'POST', new Headers())).not.toBeNull();
  answers = async () => new Response('{}', { status: 403 });
  expect((await phoneFetch(url)).status).toBe(403);
  online = false;
  await expect(phoneFetch(url)).rejects.toThrow();
});

it('keeps the member signed in without internet, and lets the session end with internet', async () => {
  const { phoneStorage } = await load();
  const old = { expires_at: 1000, access_token: 'x' };
  phoneStorage.setItem('sb-x-auth-token', JSON.stringify(old));
  expect(JSON.parse((await phoneStorage.getItem('sb-x-auth-token'))!)).toEqual(old);
  online = false;
  expect(JSON.parse((await phoneStorage.getItem('sb-x-auth-token'))!).expires_at * 1000).toBeGreaterThan(Date.now());
});
