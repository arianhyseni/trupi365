import type { en as English } from './en';
import { startWording, wordingOf } from './wording';

export type Language = 'sq' | 'en';

/** An Albanian text of the site. Each one needs its English text in en.ts, or the build fails. */
export type Text = keyof typeof English;

/** The address decides the language. It stays the same until the page loads again, so texts can also be read once, outside components. */
export const lang: Language = typeof location !== 'undefined' && /^\/en(\/|$)/.test(location.pathname) ? 'en' : 'sq';

// Only English pages load the English texts, which are a large file.
const en = lang === 'en' ? (await import('./en')).en : null;

// Every module that shows texts waits for this one, so also texts that are read only once are the changed ones.
if (lang === 'sq' && typeof location !== 'undefined') await startWording();

/** The words in the language of the page, before the values are filled in. */
export const wordsOf = (text: Text): string => (en ? en[text] : wordingOf(text));

/** The word after a number: {sets:set|sets} is "set" for 1 and "sets" for the rest. */
export const plural = (value: unknown, one: string, many: string) => (String(value) === '1' ? one : many);

/** A text in the language of the page. Write the Albanian one, with {name} where a value goes. */
export function t(text: Text, values: Record<string, string | number> = {}): string {
  return wordsOf(text).replace(/\{(\w+)(?::([^|}]*)\|([^}]*))?\}/g, (_, name: string, one?: string, many?: string) =>
    (one === undefined ? String(values[name]) : plural(values[name], one, many!)));
}

const KEY = 'trupi365.language';

/** The language someone chose on this device, or null. */
export function chosenLanguage(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function chooseLanguage(next: Language) {
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Without storage the address still keeps the language.
  }
}
