import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { fromEnglish, toEnglish } from './address';
import { en } from './en';
import { t } from './index';
import { workoutNames } from './workoutNames';

const albanianLetters = /[ëç]/i;
const texts = Object.entries(en);

/** Loads a part of the site again, as if the page was opened in English. */
async function inEnglish<T>(load: () => Promise<T>): Promise<T> {
  vi.resetModules();
  vi.stubGlobal('location', { pathname: '/en', origin: 'https://trupi365.com' });
  return load();
}

afterEach(() => vi.unstubAllGlobals());

it('knows the English name of every workout on Albanian pages too', async () => {
  const { allWorkoutNames } = await import('../data/plans');
  expect(allWorkoutNames.filter((name) => !(name in workoutNames))).toEqual([]);
});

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
    // Exercise names have their English name next to them, and the steps and rules have a file for each language.
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.|i18n[\\/](en|workoutNames)\.ts|data[\\/]((steps|knowledge)[\\/]sq|exercises|moreExercises|fitnessProgram)\.ts/.test(file));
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

it('shows a changed Albanian text and exercise name everywhere, and keeps the address and the saved name', async () => {
  vi.resetModules();
  vi.stubGlobal('location', { pathname: '/', origin: 'https://trupi365.com' });
  vi.stubGlobal('fetch', async () => Response.json({ 'Hap prapa': 'Çap prapa', 'Këmbë dhe bark': 'Kambë dhe bark', 'Peshë dore': 'Gira' }));
  const [i18n, { library }, { moves }, { sampleWeek }, { newDraft }] = await Promise.all([
    import('./index'), import('../data/library'), import('../data/hiitProgram'), import('../lib/week'), import('../lib/training'),
  ]);
  expect(i18n.t('Këmbë dhe bark')).toBe('Kambë dhe bark');
  expect(library.find((e) => e.id === 'lunge')).toMatchObject({ name: 'Çap prapa', original: 'Hap prapa', slug: 'hap-prapa' });
  expect(library.find((e) => e.id === 'gobletSquat')).toMatchObject({ equipment: 'Gira' });
  expect(moves.lunge.name).toBe('Çap prapa');
  const [workout] = sampleWeek('home', 2);
  expect(workout.name).toBe('Kambë dhe bark');
  expect(newDraft({ ...workout, plans: [] }, '2026-12-25').name).toBe('Këmbë dhe bark');
});

it('translates addresses there and back', () => {
  for (const [pathname, search, hash, english] of [
    ['/', '', '', '/en'],
    ['/', '?sporti=hiit', '#sporti', '/en?sport=hiit#sport'],
    ['/regjistrohu', '?sporti=hiit&mosha=24', '', '/en/sign-up?sport=hiit&age=24'],
    ['/kalendari/shto', '?data=2026-12-24', '', '/en/calendar/add?date=2026-12-24'],
    ['/admin/anetaret', '?gjendja=new&faqja=2', '', '/en/admin/members?status=new&page=2'],
    ['/ushtrimet/ushtrime-per-bark', '?muskuli=abs', '', '/en/exercises/ab-exercises?muscle=abs'],
    ['/fshi-llogarine', '', '', '/en/delete-account'],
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
