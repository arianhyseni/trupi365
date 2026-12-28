import type { User } from '@supabase/supabase-js';
import { expect, it, vi } from 'vitest';

vi.mock('./supabase', () => ({ supabase: {} }));
const { owesCode } = await import('./secondStep');

const session = (aal: string, ...statuses: string[]) => ({
  // The name makes the text use the letters that differ in the address-safe form.
  access_token: `x.${Buffer.from(JSON.stringify({ aal, name: 'ë?>ÿÿ~~' })).toString('base64url')}.x`,
  user: { factors: statuses.map((status) => ({ status })) } as User,
});

it('asks for the code only when a phone is connected and the code is missing', () => {
  expect(owesCode(session('aal1', 'verified'))).toBe(true);
  expect(owesCode(session('aal2', 'verified'))).toBe(false);
  expect(owesCode(session('aal1', 'unverified'))).toBe(false);
  expect(owesCode(session('aal1'))).toBe(false);
  expect(owesCode({ ...session('aal1'), user: {} as User })).toBe(false);
});
