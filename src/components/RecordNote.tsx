import { useState } from 'react';
import medal from '../assets/objects/medal.webp';
import { recordsIn, type NewRecord } from '../lib/records';
import type { SavedWorkout } from '../lib/training';
import { weightText } from '../lib/units';
import { t } from '../i18n';
import { posterOfRecord, type Poster } from '../lib/successPoster';
import { exerciseName } from './ExerciseName';
import { SuccessPoster } from './SuccessPoster';

/** The record in words, such as "62,5 kg × 8". */
export function recordText({ kind, set }: Pick<NewRecord, 'kind' | 'set'>): string {
  if (kind === 'seconds') return `${set.seconds}\u00a0s`;
  if (set.kg) return `${weightText(set.kg)} × ${set.reps}`;
  return t('{count} përsëritje', { count: set.reps ?? 0 });
}

const beforeText = ({ kind, before }: NewRecord) => (kind === 'kg' ? weightText(before) : kind === 'seconds' ? `${before}\u00a0s` : t('{count} përsëritje', { count: before }));

/** A record that was just broken. `name` is for lists with more than one exercise. */
export function RecordNote({ record, name }: { record: NewRecord; name?: string }) {
  return (
    <div className="record">
      <img src={medal} alt="" />
      <p>
        <small>{name ?? t('Rekord i ri')}</small>
        <b>{recordText(record)}</b>
        {record.before > 0 && <span>{t('Më parë {before}', { before: beforeText(record) })}</span>}
      </p>
    </div>
  );
}

/** The records of a finished workout, or nothing. `history` is newest first and may hold the workout itself. */
export function NewRecords({ workout, history }: { workout: SavedWorkout; history: SavedWorkout[] }) {
  const [poster, setPoster] = useState<Poster | null>(null);
  const records = recordsIn(workout, history);
  if (!records.length) return null;
  return (
    <section className="records">
      <h2>{t('Rekorde të reja')}</h2>
      <ul>{records.map((r) => <li key={r.id}><RecordNote record={r} name={exerciseName(r.id, r.name)} /></li>)}</ul>
      <button type="button" className="button button--quiet" onClick={() => setPoster(posterOfRecord(records[0]))}>{t('Shpërndaje')}</button>
      {poster && <SuccessPoster poster={poster} onClose={() => setPoster(null)} />}
    </section>
  );
}
