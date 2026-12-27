import { expect, test } from 'vitest';
import worker from '../../worker/index';
import { mayReload } from './lazyPart';

test('a missing part reloads the page once a minute at most', () => {
  const saved = new Map<string, string>();
  const storage = { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => void saved.set(key, value) };
  const now = Date.UTC(2026, 11, 27);
  expect(mayReload(storage, now)).toBe(true);
  expect(mayReload(storage, now + 59_000)).toBe(false);
  expect(mayReload(storage, now + 61_000)).toBe(true);
});

test('a removed file is not found and never kept, and other addresses go to the site', async () => {
  const env = { ASSETS: { fetch: async () => new Response('the site') } };
  const missing = await worker.fetch(new Request('https://trupi365.com/assets/v2/index-old.js'), env);
  expect(missing.status).toBe(404);
  expect(missing.headers.get('Cache-Control')).toBe('no-store');
  expect(await (await worker.fetch(new Request('https://trupi365.com/ushtrimet'), env)).text()).toBe('the site');
});
