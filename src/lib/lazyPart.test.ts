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
  expect(await (await worker.fetch(new Request('https://trupi365.com/java-ime'), env)).text()).toBe('the site');
});

test('search engines keep out of the pages for members, and hear when a page does not exist', async () => {
  const env = { ASSETS: { fetch: async () => new Response('the app') } };
  const statusOf = async (path: string) => {
    const answer = await worker.fetch(new Request(`https://trupi365.com${path}`), env);
    expect(answer.headers.get('X-Robots-Tag')).toBe('noindex');
    return answer.status;
  };
  for (const path of ['/java-ime', '/en/my-week', '/kalendari/shto', '/progresi/ushtrimi/lunge', '/admin/anetaret', '/regjistrohu']) expect(await statusOf(path), path).toBe(200);
  for (const path of ['/nuk-ka', '/en/nothing', '/ushtrimet/nuk-ka', '/en/exercises/nothing']) expect(await statusOf(path), path).toBe(404);
});
