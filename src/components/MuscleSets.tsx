import { SHOW_SWIMMING } from '../data/swimming';
import { formatNumber } from '../lib/text';
import { LOW_SETS, weeklyOverview, type WorkoutSets } from '../lib/volume';
import { t } from '../i18n';

/** Sets that fill a bar in the list. */
const FULL_BAR = 14;

export function PanelTitle({ title, note }: { title: string; note?: string }) {
  return (
    <div className="panel-title">
      <h2>{title}</h2>
      {note && <span>{note}</span>}
    </div>
  );
}

interface Props {
  exercises: WorkoutSets[];
  /** Names the muscles with little work. Not for a personal program, because members can't change that one. */
  pointOut: boolean;
  /** The time that the sets are from. */
  note?: string;
}

/** The weekly sets of every muscle, as bars. */
export function MuscleSets({ exercises, pointOut, note = t('gjithë java') }: Props) {
  const overview = weeklyOverview(exercises);
  const forgotten = overview.filter((m) => m.sets < LOW_SETS).map((m) => m.name.toLowerCase());
  return (
    <>
      <PanelTitle title={t('Seri për muskul')} note={note} />
      <ul className="muscle-bars">
        {overview.map((m) => (
          <li key={m.id} className={m.sets < LOW_SETS ? 'is-low' : undefined}>
            <span>{m.name}</span>
            <span className="muscle-bars__track" aria-hidden="true">
              <span style={{ width: `${Math.min(100, (m.sets / FULL_BAR) * 100)}%` }} />
            </span>
            <b>{formatNumber(Math.round(m.sets * 2) / 2)}</b>
          </li>
        ))}
      </ul>
      {pointOut && <p>
        {forgotten.length ? t('Pak punë këtë javë: {forgotten}.', { forgotten: forgotten.join(', ') }) : t('Asnjë muskul i harruar këtë javë.')}
        {exercises.some((e) => e.sets === 0) && <> {SHOW_SWIMMING ? t('Noti ngjyros trupin, por nuk numërohet si seri.') : t('Kardioja ngjyros trupin, por nuk numërohet si seri.')}</>}
      </p>}
    </>
  );
}
