import { Icon, icons, type IconName } from '../components/Icon';

/** The drawings that only the admin panel needs. The rest comes from the site. */
const own = {
  people: 'M5.5 8a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M15.5 4.800a3.5 3.5 0 0 1 0 6.400M18 14.500c2 .8 3.2 2.7 3.5 5.5',
  bell: 'M4 10v4h3l8 4.500v-13L7 10ZM18.5 9a4 4 0 0 1 0 6M8 14l1.5 5.5',
  word: 'M4 18L9 5.5 14 18M5.8 14h6.400M16.5 11.500c3-1.5 4.5 0 4.5 2V18M21 14.500c-3 0-5 .3-5 2s3.5 2.5 5 0',
  clock: 'M12 20.500a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 7v5.500l3.5 2',
  done: 'M7 5h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3ZM8 3v4M16 3v4M8.5 14l2.5 2.5 4.5-5',
  home: 'M4 9h10a5.5 5.5 0 0 1 0 11H8M8 5L4 9l4 4',
  down: 'M12 4v11M7.5 11l4.5 4.5 4.5-4.500M4.5 20h15',
  tick: 'M5 12.500l4.5 4.500L19 7.5',
  unlock: 'M7 10.500h10a2 2 0 0 1 2 2V18a2.5 2.5 0 0 1-2.5 2.500h-9A2.5 2.5 0 0 1 5 18v-5.500a2 2 0 0 1 2-2ZM8 10.500V8a4 4 0 0 1 7.5-2',
  bin: 'M4.5 7h15M9.5 7V4h5v3M6.5 7l1 13.500h9l1-13.500M10.5 11v6M13.5 11v6',
  eye: 'M2.5 12c2.5-4.5 5.5-6.5 9.5-6.500s7 2 9.5 6.500c-2.5 4.5-5.5 6.5-9.5 6.500S5 16.5 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  eyeOff: 'M4 4l16 16M9.5 6c.8-.3 1.6-.5 2.5-.5 4 0 7 2 9.5 6.5-.8 1.5-1.7 2.7-2.7 3.700M15 17.800c-1 .5-2 .7-3 .7-4 0-7-2-9.5-6.5 1-1.9 2.2-3.4 3.5-4.5',
  aim: 'M12 20.500a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 15.500a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  level: 'M5 20v-4M12 20v-9M19 20V5',
  info: 'M12 20.500a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 11v5M12 7.800v.1',
  personAdd: 'M6 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 20.500c.7-4.3 3.3-6 7-6 1.5 0 2.8.3 4 .8M18.5 16v6M15.5 19h6',
  personOff: 'M6 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 20.500c.7-4.3 3.3-6 7-6 1.5 0 2.8.3 4 .8M16.5 17l4.5 4.500M21 17l-4.5 4.5',
  chatOff: 'M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM9.5 8.500l5 5M14.500 8.500l-5 5',
  open: 'M10 5H5v14h14v-5M14 4.500h5.500V10M19 5l-8 8',
  idea: 'M9 17.500c0-2-3-3.5-3-7.500a6 6 0 0 1 12 0c0 4-3 5.5-3 7.500ZM9.5 21h5',
};

export type AdminIconName = IconName | keyof typeof own;

export const AdminIcon = ({ name }: { name: AdminIconName }) => (
  name in icons ? <Icon name={name as IconName} /> : <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={own[name as keyof typeof own]} /></svg>
);
