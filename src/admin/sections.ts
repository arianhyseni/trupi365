import { t } from '../i18n';
import type { AdminIconName } from './AdminIcon';

export interface Section {
  to: string;
  name: string;
  icon: AdminIconName;
  /** The square behind its icon, everywhere in the panel. */
  color: string;
}

export const sections = {
  overview: { to: '/admin', name: t('Përmbledhja'), icon: 'progress', color: '#56616e' },
  messages: { to: '/admin/mesazhet', name: t('Mesazhet'), icon: 'chat', color: '#0d7ea8' },
  members: { to: '/admin/anetaret', name: t('Anëtarët'), icon: 'people', color: '#3b63d0' },
  workouts: { to: '/admin/stervitjet', name: t('Stërvitjet'), icon: 'done', color: '#12806f' },
  exercises: { to: '/admin/ushtrimet', name: t('Ushtrimet'), icon: 'week', color: '#6a4fd8' },
  knowledge: { to: '/admin/njohurite', name: t('Njohuritë'), icon: 'book', color: '#9340b8' },
  texts: { to: '/admin/fjalet', name: t('Fjalët'), icon: 'word', color: '#b23b86' },
  announcement: { to: '/admin/njoftimi', name: t('Njoftimi'), icon: 'bell', color: '#c23a5a' },
  admins: { to: '/admin/administratoret', name: t('Administratorët'), icon: 'admin', color: '#4d7488' },
  log: { to: '/admin/ditari', name: t('Ditari'), icon: 'clock', color: '#6b6f8f' },
} satisfies Record<string, Section>;

export type SectionName = keyof typeof sections;

export const groups: { name: string | null; list: SectionName[] }[] = [
  { name: null, list: ['overview'] },
  { name: t('Njerëzit'), list: ['messages', 'members', 'workouts'] },
  { name: t('Përmbajtja'), list: ['exercises', 'knowledge', 'texts', 'announcement'] },
  { name: t('Paneli'), list: ['admins', 'log'] },
];

/** The section an address belongs to, also for what is open in it. */
export function sectionOf(pathname: string): Section | undefined {
  const [, admin, part] = pathname.split('/');
  return Object.values(sections).find((s) => s.to === (part ? `/${admin}/${part}` : `/${admin}`));
}
