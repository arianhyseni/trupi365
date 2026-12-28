import { expect, it } from 'vitest';
import { messageFor } from './useBrowserMessages';

const field = (type: string, validity: Partial<ValidityState>) => messageFor({ type, validity, minLength: 8 });

it('says in the language of the site what is wrong with a field', () => {
  expect(field('checkbox', { valueMissing: true })).toBe('Shëno këtë kuti për të vazhduar.');
  expect(field('email', { valueMissing: true })).toBe('Plotësoje këtë fushë.');
  expect(field('email', { typeMismatch: true })).toMatch(/emri@gmail.com/);
  expect(field('password', { tooShort: true })).toBe('Të paktën 8 shenja.');
  expect(field('text', { patternMismatch: true })).toBe('Kontrolloje këtë fushë.');
});
