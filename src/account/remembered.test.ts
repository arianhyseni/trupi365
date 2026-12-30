import { afterEach, expect, it } from 'vitest';
import { forget, loadAndKeep, mayChange, recall } from './remembered';

afterEach(forget);

it('keeps what was loaded, only for the same member and until something changes', async () => {
  await loadAndKeep('account', 'a', async () => 1);
  expect(recall('account', 'a')).toBe(1);
  expect(recall('account', 'b')).toBeNull();
  expect(recall('account', undefined)).toBeNull();
  forget();
  expect(recall('account', 'a')).toBeNull();
});

it('does not keep what was read before a change', async () => {
  let done = (_: number) => {};
  const loading = loadAndKeep('account', 'a', () => new Promise<number>((resolve) => { done = resolve; }));
  forget();
  done(1);
  expect(await loading).toBe(1);
  expect(recall('account', 'a')).toBeNull();
});

it('knows which requests may change something', () => {
  const at = (path: string) => `https://x.supabase.co/rest/v1/${path}`;
  expect(mayChange(at('profiles?select=*'))).toBe(false);
  expect(mayChange(at('profiles?id=eq.1'), 'PATCH')).toBe(true);
  expect(mayChange(at('rpc/use_own_program'), 'POST')).toBe(true);
  expect(mayChange(at('rpc/new_messages'), 'POST')).toBe(false);
  expect(mayChange('https://x.supabase.co/auth/v1/token', 'POST')).toBe(false);
});
