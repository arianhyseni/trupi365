import { useSyncExternalStore, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Sport } from '../account/options';
import { bodyAreas } from '../data/bodyAreas';
import { figures } from '../data/figures';
import type { LibraryExercise } from '../data/library';
import { sportLooks } from '../data/sportLooks';
import { t } from '../i18n';
import { AdminIcon, type AdminIconName } from './AdminIcon';
import type { AdminRole, MemberRow } from './data';
import { dayOf, daysAgo, isRecent } from './format';

/** An icon on a square of its own color. */
export const Tile = ({ icon, color }: { icon: AdminIconName; color: string }) => <span className="adm-tile" style={{ background: color }}><AdminIcon name={icon} /></span>;

/** The first letter of someone, always on the same color. */
export function Initial({ name, email }: { name: string | null; email: string | null }) {
  const text = name || email || '?';
  const hue = 160 + [...(email ?? text)].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 997, 0) % 190;
  return <span className="adm-initial" style={{ background: `hsl(${hue} 34% 32%)` }} aria-hidden="true">{Array.from(text.trim())[0]?.toUpperCase()}</span>;
}

export type Tone = 'good' | 'wait' | 'off' | 'bad' | 'new';

/** A word with a dot in front of it. */
export const State = ({ tone, children }: { tone: Tone; children: ReactNode }) => <span className="adm-state" data-tone={tone}>{children}</span>;

export const Role = ({ role }: { role: AdminRole }) => <span className="adm-role" data-role={role}>{role === 'super' ? 'Super admin' : 'Admin'}</span>;

/** Whether someone trains, stopped, or never began. The same three groups as in the database. */
export function trainingOf({ last_workout }: Pick<MemberRow, 'last_workout'>): { tone: Tone; text: string } {
  if (!last_workout) return { tone: 'off', text: t('Ende pa filluar') };
  return isRecent(last_workout) ? { tone: 'good', text: t('Po stërvitet') } : { tone: 'wait', text: t('Ka ndaluar') };
}

/** What someone did last, for a short line under the name. */
export const lastDone = (m: Pick<MemberRow, 'last_workout' | 'created_at'>) => (
  m.last_workout ? t('U stërvit {day}', { day: daysAgo(m.last_workout) }) : t('U regjistrua {day}', { day: daysAgo(dayOf(m.created_at)) })
);

export const SportPicture = ({ sport }: { sport: Sport | null }) => (sport ? <span className="adm-object"><img src={sportLooks[sport].alone} alt="" width="560" height="560" loading="lazy" /></span> : null);

/** The exercise itself, or the part of the body it is for. */
export function ExercisePicture({ exercise: { id, main } }: { exercise: LibraryExercise }) {
  const still = figures[id]?.still;
  const area = bodyAreas.find((a) => a.muscles.includes(main[0])) ?? bodyAreas[0];
  return <span className="adm-picture" data-figure={still !== undefined}><img src={still ?? area.image} alt="" loading="lazy" /></span>;
}

const wide = '(min-width: 900px)';
const subscribe = (listener: () => void) => {
  const query = matchMedia(wide);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
};
/** From here on the list and what is open stand side by side. */
export const useWide = () => useSyncExternalStore(subscribe, () => matchMedia(wide).matches);

interface SplitProps {
  kind: string;
  /** On a phone, what is open takes the place of the list. */
  open: boolean;
  list: ReactNode;
  children: ReactNode;
}

export const Split = ({ kind, open, list, children }: SplitProps) => (
  <div className={`adm-split adm-split--${kind}`} data-open={open}>
    <div className="adm-split__list">{list}</div>
    <section className="adm-panel adm-split__open">{children}</section>
  </div>
);

/** Only a phone needs the way back. */
export const BackToList = ({ to }: { to: string }) => <Link className="button button--quiet button--small adm-back" to={to}><AdminIcon name="back" />{t('Te lista')}</Link>;

/** Stands where something will open. */
export const Nothing = ({ icon, children }: { icon: AdminIconName; children: ReactNode }) => <div className="adm-nothing"><AdminIcon name={icon} /><p>{children}</p></div>;

interface ChipsProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string; count?: number; picture?: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
}

/** A row of filters where one is chosen. */
export function Chips<T extends string>({ label, options, value, onChange }: ChipsProps<T>) {
  return (
    <div className="adm-chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.picture}{o.label}{o.count !== undefined && <em>{o.count}</em>}</button>
      ))}
    </div>
  );
}
