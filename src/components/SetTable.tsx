import { Fragment, useState } from 'react';
import {
  fieldsOf, readSet, setText, shownSet, typeClock, type DraftExercise, type DraftSet, type Field, type LoggedSet,
} from '../lib/training';
import { WeightPicker } from './WeightPicker';
import { t } from '../i18n';

const fieldNames: Record<Field, string> = { kg: 'kg', reps: t('përsëritje'), seconds: t('sekonda'), meters: t('metra') };
const headings: Record<Field, string> = { kg: 'kg', reps: t('Përs.'), seconds: t('Sek.'), meters: 'm' };

const problems: Record<Field, string> = {
  kg: t('Zgjidh peshën ose shkruaje, për shembull 12,5.'),
  reps: t('Shkruaje sa përsëritje bëre.'),
  seconds: t('Shkruaje sa sekonda zgjati.'),
  meters: t('Shkruaje sa metra bëre.'),
};

interface Props {
  exercise: DraftExercise;
  /** Results of the last workout with this exercise. */
  last?: LoggedSet[];
  /** Today's weight, when it should differ from last time. */
  suggested?: number;
  /** In a circuit, a set is called a round. */
  circuit?: boolean;
  onChange: (sets: DraftSet[]) => void;
  /** Called after a set is ticked, not after a tick is removed. */
  onDone?: () => void;
}

/** One row per set: last time's result, today's fields and the tick. */
export function SetTable({ exercise, last: before, suggested, circuit, onChange, onDone }: Props) {
  const { kind, sets } = exercise;
  const unit = circuit ? t('Raundi') : t('Seria');
  const fields = fieldsOf[kind];
  // With another weight, last time's repetitions say little.
  const last = suggested === undefined ? before : before?.map(() => ({ kg: suggested }));
  const [problem, setProblem] = useState<{ row: number; field: Field } | null>(null);
  /** The set whose weight is being chosen. */
  const [choosing, setChoosing] = useState<number | null>(null);
  const isClock = (field: Field) => kind === 'distance' && field === 'seconds';

  const replace = (row: number, next: DraftSet) => onChange(sets.map((set, i) => (i === row ? next : set)));

  const type = (row: number, field: Field, value: string) => {
    const next = { ...sets[row], [field]: isClock(field) ? typeClock(value) : value };
    setProblem(null);
    // A ticked set always holds results that can be saved.
    replace(row, { ...next, done: next.done && 'set' in readSet(exercise, next) });
  };

  const tick = (row: number) => {
    const set = sets[row];
    if (set.done) return replace(row, { ...set, done: false });
    const shown = shownSet(exercise, row, last);
    const read = readSet(exercise, shown);
    if ('missing' in read) {
      setProblem({ row, field: read.missing });
      setChoosing(read.missing === 'kg' ? row : null);
      document.getElementById(fieldId(row, read.missing))?.focus();
      return;
    }
    setProblem(null);
    setChoosing(null);
    replace(row, { ...shown, done: true });
    onDone?.();
  };

  const fieldId = (row: number, field: Field) => `${exercise.id}-${row}-${field}`;
  const pickerId = (row: number) => `${exercise.id}-${row}-weights`;

  return (
    <div className="sets" data-fields={fields.length}>
      <div className="sets__row sets__head" aria-hidden="true">
        <span>{unit}</span>
        <span>{t('Herën e kaluar')}</span>
        {fields.map((field) => <span key={field}>{isClock(field) ? t('Koha') : headings[field]}</span>)}
        <span />
      </div>
      {sets.map((set, row) => {
        const shown = shownSet(exercise, row, last);
        const name = `${unit} ${row + 1}`;
        return (
          <Fragment key={row}>
            <div className={set.done ? 'sets__row is-done' : 'sets__row'} role="group" aria-label={name}>
              <span>{row + 1}</span>
              <span className="sets__last">
                <span className="visually-hidden">{t('Herën e kaluar:')}{' '}</span>
                {before?.[row] ? setText(kind, before[row]) : '–'}
              </span>
              {fields.map((field) => {
                const wrong = problem?.row === row && problem.field === field;
                const describedBy = wrong ? `${exercise.id}-problem` : undefined;
                if (field === 'kg') {
                  return (
                    <button
                      key={field} type="button" id={fieldId(row, field)} className={wrong ? 'sets__kg is-wrong' : 'sets__kg'}
                      aria-label={`${name}, kg: ${shown.kg || t('pa peshë')}`} aria-describedby={describedBy}
                      aria-expanded={choosing === row} aria-controls={choosing === row ? pickerId(row) : undefined}
                      onClick={() => setChoosing(choosing === row ? null : row)}
                    >
                      {shown.kg || <span>–</span>}
                    </button>
                  );
                }
                return (
                  <input
                    key={field} id={fieldId(row, field)} value={shown[field]} autoComplete="off" enterKeyHint="done"
                    inputMode="numeric" maxLength={6} placeholder={field === 'reps' ? exercise.target : undefined}
                    aria-label={`${name}, ${isClock(field) ? t('koha në minuta dhe sekonda') : fieldNames[field]}`}
                    aria-invalid={wrong || undefined} aria-describedby={describedBy}
                    onFocus={(e) => { setChoosing(null); e.target.select(); }}
                    onChange={(e) => type(row, field, e.target.value)}
                  />
                );
              })}
              <button type="button" className="tick" aria-pressed={set.done} aria-label={t('{name} u krye', { name })} onClick={() => tick(row)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </button>
            </div>
            {choosing === row && (
              <WeightPicker
                id={pickerId(row)} exerciseId={exercise.id} name={name} value={shown.kg ?? ''} optional={exercise.optionalWeight}
                onChange={(value) => type(row, 'kg', value)}
                onClose={() => { setChoosing(null); document.getElementById(fieldId(row, 'kg'))?.focus({ preventScroll: true }); }}
              />
            )}
          </Fragment>
        );
      })}
      <div role="alert">
        {problem && <p className="sets__problem" id={`${exercise.id}-problem`}>{problem.field === 'seconds' && kind === 'distance' ? t('Shkruaje kohën, për shembull 1:05.') : problems[problem.field]}</p>}
      </div>
      <button type="button" className="sets__add" onClick={() => onChange([...sets, { done: false }])}>{circuit ? t('Shto raund') : t('Shto seri')}</button>
    </div>
  );
}
