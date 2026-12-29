import { StrictMode, type ReactNode } from 'react';
import { prerender } from 'react-dom/static';
import { parsePath, Router, type Navigator, type To } from 'react-router';
import { latestEdits, loadExerciseEdits } from './account/exerciseEdits';
import { App } from './App';
import { ALL_EXERCISES, areaPages } from './data/bodyAreas';
import { figures } from './data/figures';
import { library } from './data/library';
import { pageOf } from './data/pages';
import { lang } from './i18n';
import { addressIn } from './i18n/address';

/** Writes the public pages as HTML, so search engines, and links in chats, see them without running the app. scripts/prerender.mjs starts it, once for each language. */

export interface WrittenPage {
  /** The address in this language, and in the other one. */
  address: string;
  other: string;
  /** The tags for the head, and the page itself. */
  head: string;
  body: string;
  /** The colors of the page, see posters.css. */
  colors: string | undefined;
  /** The picture for Google Images. */
  picture?: string;
}

const other = lang === 'en' ? 'sq' : 'en';
const address = (language: 'sq' | 'en', to: To) => {
  const { pathname = '/', search = '', hash = '' } = typeof to === 'string' ? parsePath(to) : to;
  return addressIn(language, { pathname, search, hash });
};
const nowhere = () => {};
const navigator: Navigator = { createHref: (to) => address(lang, to), go: nowhere, push: nowhere, replace: nowhere };

async function htmlOf(page: ReactNode): Promise<string> {
  const errors: unknown[] = [];
  // In one piece: parts that come later need a script in the page, which our security rules forbid.
  const { prelude } = await prerender(page, { progressiveChunkSize: Number.MAX_SAFE_INTEGER, onError: (error) => { errors.push(error); } });
  const html = await new Response(prelude).text();
  if (errors.length) throw errors[0];
  return html;
}

async function write(path: string, otherPath = path, picture?: string): Promise<WrittenPage> {
  const html = await htmlOf(<StrictMode><Router location={path} navigator={navigator}><App /></Router></StrictMode>);
  // React puts the tags for the head first.
  const head = /^(?:<title>.*?<\/title>|<(?:meta|link)\b[^>]*>)+/s.exec(html)?.[0] ?? '';
  if (!head.includes('rel="canonical"')) throw new Error(`${path} has no PageHead`);
  if (/<script(?! type="application\/ld\+json")/.test(html)) throw new Error(`${path} came in parts`);
  return { address: address(lang, path), other: address(other, otherPath), head, body: html.slice(head.length), colors: pageOf(path), picture };
}

export async function writePages(): Promise<WrittenPage[]> {
  // Without the database, the pages are written with the texts in the code. The app corrects them when it opens.
  await loadExerciseEdits().catch((error) => console.warn('The exercise changes did not load.', error));
  const pages = [];
  for (const path of ['/', '/ushtrimet', ALL_EXERCISES, ...areaPages.map((a) => `/ushtrimet/${a.slug}`), '/hyr', '/privatesia', '/kushtet', '/fshi-llogarine']) pages.push(await write(path));
  for (const e of library) {
    if (!latestEdits().get(e.id)?.hidden) pages.push(await write(`/ushtrimet/${e.slug}`, `/ushtrimet/${e.otherSlug}`, figures[e.id]?.still));
  }
  return pages;
}

/** Exercise pages opened with the name of the other language. */
export const renamed = (): [string, string][] => library.filter((e) => e.slug !== e.otherSlug).map((e) => [address(lang, `/ushtrimet/${e.otherSlug}`), address(lang, `/ushtrimet/${e.slug}`)]);
