import type { Path } from 'react-router';
import { UNSAFE_createBrowserHistory as createBrowserHistory, createPath, parsePath, type To } from 'react-router';
import { lang, type Language } from './index';

// Pages, links and the router only know the Albanian addresses. The English ones exist only in the address bar.
const pages = {
  ushtrimet: 'exercises', regjistrohu: 'sign-up', hyr: 'sign-in', konfirmo: 'confirm', 'harrova-fjalekalimin': 'forgot-password', 'fjalekalim-i-ri': 'new-password',
  fillimi: 'start', 'java-ime': 'my-week', profili: 'profile', stervitja: 'workout', 'ora-e-aerobise': 'aerobics-class', 'ora-hiit': 'hiit-class', kohematesi: 'timer', ecja: 'walk', udhetim: 'travel', 'dita-e-pare': 'first-day', kalendari: 'calendar', shto: 'add', aktivitet: 'activity', permbledhja: 'summary', 'programi-im': 'my-program', 'i-ri': 'new', forca: 'powerlifting', programi: 'program', gjumi: 'sleep', viti: 'year', progresi: 'progress', ushtrimi: 'exercise', rekordet: 'records', muskujt: 'muscles', muaji: 'month', masat: 'measurements', testi: 'test', ushqimi: 'food', privatesia: 'privacy', kushtet: 'terms', 'fshi-llogarine': 'delete-account',
  anetaret: 'members', stervitjet: 'workouts', njoftimi: 'announcement', administratoret: 'admins', ditari: 'log', njohurite: 'knowledge', fjalet: 'words', mesazhet: 'messages',
};
/** Names in the ?query. */
const names = { sporti: 'sport', mosha: 'age', data: 'date', faqja: 'page', kerko: 'search', gjendja: 'status', qellimi: 'goal', vendi: 'place', ditet: 'days', lloji: 'style', pjesa: 'part', minuta: 'minutes', muskuli: 'muscle', shtese: 'extra', muaji: 'month' };
/** Parts of a page, after the #. */
const parts = { sporti: 'sport', si: 'how', une: 'me', java: 'week', shendeti: 'health', llogaria: 'account', kujtesa: 'reminders', ora: 'watch', pjese: 'part' };

type Words = Record<string, string>;
const swap = (words: Words): Words => Object.fromEntries(Object.entries(words).map(([a, b]) => [b, a]));
const change = (words: Words, word: string) => (Object.hasOwn(words, word) ? words[word] : word);

const query = (search: string, words: Words) => search.replace(/([?&])([^=&]+)/g, (_, mark: string, name: string) => mark + change(words, name));
const hashOf = (hash: string, words: Words) => hash && `#${change(words, hash.slice(1))}`;

/** /java-ime becomes /en/my-week. Exercise names and ids stay as they are. */
export const toEnglish = ({ pathname, search, hash }: Path): Path => ({
  pathname: `/en${pathname}`.split('/').map((word) => change(pages, word)).join('/').replace(/\/$/, ''),
  search: query(search, names),
  hash: hashOf(hash, parts),
});

export const fromEnglish = ({ pathname, search, hash }: Path): Path => ({
  pathname: pathname.replace(/^\/en(?=\/|$)/, '').split('/').map((word) => change(swap(pages), word)).join('/') || '/',
  search: query(search, swap(names)),
  hash: hashOf(hash, swap(parts)),
});

/** The address of a page in a language, from the Albanian one. */
export const addressIn = (language: Language, page: Path): string => createPath(language === 'en' ? toEnglish(page) : page);

/** A full link to a page, for emails. */
export const linkTo = (pathname: string) => location.origin + addressIn(lang, { pathname, search: '', hash: '' });

/** The browser's history with English addresses outside and Albanian ones inside. */
export function createEnglishHistory() {
  const browser = createBrowserHistory({ v5Compat: true });
  type Listener = Parameters<typeof browser.listen>[0];
  const outside = (to: To): To => {
    const { pathname, search = '', hash = '' } = typeof to === 'string' ? parsePath(to) : to;
    // Without a page, only the ?query or the # changes.
    return pathname ? toEnglish({ pathname, search, hash }) : { search: query(search, names), hash: hashOf(hash, parts) };
  };
  const inside = (place: typeof browser.location) => ({ ...place, ...fromEnglish(place) });
  return {
    get action() { return browser.action; },
    get location() { return inside(browser.location); },
    createHref: (to: To) => browser.createHref(outside(to)),
    createURL: (to: To) => browser.createURL(outside(to)),
    encodeLocation: (to: To) => browser.encodeLocation(to),
    push: (to: To, state?: unknown) => browser.push(outside(to), state),
    replace: (to: To, state?: unknown) => browser.replace(outside(to), state),
    go: (steps: number) => browser.go(steps),
    listen: (listener: Listener) => browser.listen((update) => listener({ ...update, location: inside(update.location) })),
  };
}
