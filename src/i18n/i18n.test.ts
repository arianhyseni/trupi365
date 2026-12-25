import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { fromEnglish, toEnglish } from './address';
import { en } from './en';
import { t } from './index';

const albanianLetters = /[ëç]/i;
const texts = Object.entries(en);

/** Loads a part of the site again, as if the page was opened in English. */
async function inEnglish<T>(load: () => Promise<T>): Promise<T> {
  vi.resetModules();
  vi.stubGlobal('location', { pathname: '/en', origin: 'https://trupi365.com' });
  return load();
}

afterEach(() => vi.unstubAllGlobals());

it('has the same values and marks in both languages', () => {
  const marks = (text: string) => [...new Set([...text.matchAll(/\{(\w+)|<(\w+)>/g)].map((m) => m[1] ?? `<${m[2]}>`))].sort();
  for (const [albanian, english] of texts) expect(marks(english), albanian).toEqual(marks(albanian));
});

it('has no Albanian letters in English', () => {
  expect(texts.filter(([, english]) => albanianLetters.test(english))).toEqual([]);
});

it('has an English text for everything written in Albanian on the pages', () => {
  const src = new URL('../', import.meta.url);
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' })
    // Exercise names have their English name next to them.
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.|i18n[\\/]en\.ts|data[\\/](exercises|moreExercises|fitnessProgram)\.ts/.test(file));
  const known = texts.map(([albanian]) => albanian).sort((a, b) => b.length - a.length);
  for (const file of files) {
    let code = readFileSync(new URL(file, src), 'utf8').replaceAll("\\'", "'").replaceAll('\\u00a0', '\u00a0');
    for (const text of known) code = code.replaceAll(text, '');
    expect(code.split('\n').filter((line) => albanianLetters.test(line) && !/^\s*\/[/*]/.test(line)), file).toEqual([]);
  }
});

it('fills in values, and picks the right word for one and many', async () => {
  expect(t('{count} ushtrime', { count: 1 })).toBe('1 ushtrime');
  const english = await inEnglish(() => import('./index'));
  expect(english.t('{count} ushtrime', { count: 1 })).toBe('1 exercise');
  expect(english.t('{count} ushtrime', { count: 12 })).toBe('12 exercises');
});

it('translates addresses there and back', () => {
  for (const [pathname, search, hash, english] of [
    ['/', '', '', '/en'],
    ['/', '?sporti=hiit', '#sporti', '/en?sport=hiit#sport'],
    ['/regjistrohu', '?sporti=hiit&mosha=24', '', '/en/sign-up?sport=hiit&age=24'],
    ['/kalendari/shto', '?data=2026-12-24', '', '/en/calendar/add?date=2026-12-24'],
    ['/admin/anetaret', '?gjendja=new&faqja=2', '', '/en/admin/members?status=new&page=2'],
    ['/konfirmo', '?token_hash=abc&type=email', '', '/en/confirm?token_hash=abc&type=email'],
  ]) {
    const there = toEnglish({ pathname, search, hash });
    expect(there.pathname + there.search + there.hash).toBe(english);
    expect(fromEnglish(there)).toEqual({ pathname, search, hash });
  }
});

it('shows exercises, programs and weeks in English, with one address for each exercise', async () => {
  const { library, program, plans } = await inEnglish(async () => ({
    library: await import('../data/library'), program: await import('../data/fitnessProgram'), plans: await import('../data/plans'),
  }));
  const exercises = [...Object.values(library.library), ...Object.values(program.programExercises)];
  for (const { name, english } of exercises) {
    expect(name).toBe(english);
    expect(name).not.toMatch(albanianLetters);
  }
  const slugs = Object.values(library.library).map((e) => e.slug);
  expect(new Set(slugs).size).toBe(slugs.length);
  expect(plans.workoutName('Këmbë dhe bark A')).toBe('Legs and abs A');
});
