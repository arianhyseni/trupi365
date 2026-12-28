import { useMemo, useState } from 'react';
import { labelOf, levels } from '../account/options';
import type { DaysPerWeek } from '../data/plans';
import { weekdays } from '../data/plans';
import { splitOf, type SplitId } from '../data/splits';
import { todayIso } from '../lib/date';
import { EXAMPLE_MINUTES, exampleSplits, exampleWeek } from '../lib/exampleWeek';
import { t } from '../i18n';
import { Icon } from './Icon';
import { Still } from './Still';

const SHOWN = 4;
const AGE = 30;

/** On the first page: the program for the days above, made with the same rules as those of members. */
export function ProgramPreview({ age, days }: { age: number | null; days: readonly number[] }) {
  const today = todayIso();
  const years = age ?? AGE;
  const count = days.length as DaysPerWeek;
  const choices = useMemo(() => exampleSplits(years, count, today), [years, count, today]);
  const [wanted, setWanted] = useState<SplitId | null>(null);
  const [day, setDay] = useState(days[0]);
  // Another number of days can rule out the chosen split.
  const split = choices.find(({ id }) => id === wanted) ?? choices[0];
  const week = useMemo(() => (split ? exampleWeek(years, count, split, today) : []), [years, count, split, today]);
  if (!week.length) return null;
  const picked = Math.max(days.indexOf(day), 0);
  const { exercises } = week[picked];
  return (
    <>
      <div className="preview__week">
        <h2>{t('Kështu duket programi yt')}</h2>
        <p>{t('Në Fitnes ka 22 ndarje të javës, sipas ditëve dhe përvojës. Nëse nuk di cilën, e zgjedhim ne.')}</p>
        {choices.length > 1 && (
          <div className="preview__splits" role="group" aria-label={t('Ndarja e stërvitjeve')}>
            {choices.map(({ id }) => <button key={id} type="button" aria-pressed={id === split.id} onClick={() => setWanted(id)}>{splitOf(id).name}</button>)}
          </div>
        )}
        <p aria-live="polite">{t('Shembull: fitnes, {age} vjeç, {level}, në palestër', { age: years, level: labelOf(levels, split.level).toLowerCase() })}</p>
        <div className="preview__days" role="group" data-pairs={count === 2 || count === 4} aria-label={t('Kështu duket programi yt')}>
          {week.map((workout, i) => (
            <button key={days[i]} type="button" aria-pressed={i === picked} onClick={() => setDay(days[i])}><small>{weekdays[days[i]]}</small><b>{workout.name}</b></button>
          ))}
        </div>
      </div>
      <div className="preview__day">
        {exercises.length > 0 ? (
          <>
            <ul>
              {exercises.slice(0, SHOWN).map((e) => <li key={e.name}><Still id={e.plan.id} /><b>{e.name}</b><span>{e.dose}</span></li>)}
            </ul>
            {exercises.length > SHOWN && <p>{t('Edhe {count} {count:tjetër|të tjera}, me figurë që lëviz për secilin ushtrim.', { count: exercises.length - SHOWN })}</p>}
          </>
        ) : <p>{t('Ec shpejt {minutes} minuta.', { minutes: EXAMPLE_MINUTES })}</p>}
        <p className="preview__checked"><Icon name="check" />{t('Programet i kontrollon një specialist i forcës dhe kondicionit.')}</p>
      </div>
    </>
  );
}
