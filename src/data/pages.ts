import type { IconName } from '../components/Icon';
import { t } from '../i18n';

/** Every page with a look of its own. Its colors are in posters.css, under "Colors". */
export type PageName = 'week' | 'calendar' | 'progress' | 'exercises' | 'food' | 'sleep' | 'year' | 'own' | 'timer' | 'travel' | 'test' | 'chat' | 'firstDay' | 'run' | 'swim' | 'activities' | 'profile' | 'account' | 'join' | 'legal' | 'admin';

export interface PageLink {
  page: PageName;
  name: string;
  to: string;
  icon: IconName;
}

export const pages = {
  week: { page: 'week', name: t('Java ime'), to: '/java-ime', icon: 'week' },
  calendar: { page: 'calendar', name: t('Kalendari'), to: '/kalendari', icon: 'calendar' },
  progress: { page: 'progress', name: t('Progresi'), to: '/progresi', icon: 'progress' },
  exercises: { page: 'exercises', name: t('Ushtrimet'), to: '/ushtrimet', icon: 'exercises' },
  food: { page: 'food', name: t('Ushqimi'), to: '/ushqimi', icon: 'food' },
  sleep: { page: 'sleep', name: t('Gjumi'), to: '/gjumi', icon: 'moon' },
  year: { page: 'year', name: t('Viti'), to: '/viti', icon: 'year' },
  own: { page: 'own', name: t('Programet e mia'), to: '/programi-im', icon: 'program' },
  timer: { page: 'timer', name: t('Tabata'), to: '/kohematesi', icon: 'timer' },
  travel: { page: 'travel', name: t('Pak kohë'), to: '/udhetim', icon: 'travel' },
  test: { page: 'test', name: t('Testi'), to: '/testi', icon: 'test' },
  chat: { page: 'chat', name: t('Na shkruaj'), to: '/mesazhet', icon: 'chat' },
  firstDay: { page: 'firstDay', name: t('Dita e parë në palestër'), to: '/dita-e-pare', icon: 'week' },
  activities: { page: 'activities', name: t('Aktivitetet'), to: '/aktivitetet', icon: 'heart' },
  run: { page: 'run', name: t('Vrapimi'), to: '/vrapimi', icon: 'exercises' },
  swim: { page: 'swim', name: t('Noti'), to: '/noti', icon: 'exercises' },
  profile: { page: 'profile', name: t('Profili im'), to: '/profili', icon: 'person' },
  signIn: { page: 'account', name: t('Hyr'), to: '/hyr', icon: 'person' },
  join: { page: 'join', name: t('Regjistrohu falas'), to: '/regjistrohu', icon: 'program' },
} satisfies Record<string, PageLink>;

/** Pages whose address is not in the list above. */
const others: Record<string, PageName> = {
  '/stervitja': 'week', '/ora-hiit': 'week', '/ora-e-aerobise': 'week', '/ecja': 'week', '/vrapo': 'run', '/admin': 'admin', '/forca': 'own',
  '/konfirmo': 'account', '/harrova-fjalekalimin': 'account', '/fjalekalim-i-ri': 'account',
  '/privatesia': 'legal', '/kushtet': 'legal', '/fshi-llogarine': 'legal',
};

/** The page an address belongs to, also for the pages below it. */
export function pageOf(pathname: string): PageName | undefined {
  const first = `/${pathname.split('/')[1]}`;
  return others[first] ?? Object.values(pages).find((p) => p.to === first)?.page;
}

/** While someone trains or answers the questions, no menu lies over the page on a phone. */
export const isFocused = (pathname: string) => ['/stervitja', '/ora-hiit', '/ora-e-aerobise', '/ecja', '/vrapo', '/fillimi'].includes(pathname) || pathname.endsWith('/zgjatjet');
