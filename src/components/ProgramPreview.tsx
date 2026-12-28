import { useState } from 'react';
import type { DaysPerWeek } from '../data/plans';
import { weekdays } from '../data/plans';
import { todayIso } from '../lib/date';
import { buildFitnessProgram } from '../lib/program';
import { fitnessWeek } from '../lib/week';
import { t } from '../i18n';
import { Icon } from './Icon';
import { Still } from './Still';

const SHOWN = 4;
const AGE = 30;
const MINUTES = 45;

/** On the first page: the program for the days above, made with the same rules as those of members. */
export function ProgramPreview({ age, days }: { age: number | null; days: readonly number[] }) {
  const [picked, setPicked] = useState(0);
  const today = todayIso();
  const years = age ?? AGE;
  const count = days.length as DaysPerWeek;
  const program = buildFitnessProgram({
    member_number: 1, birth_year: Number(today.slice(0, 4)) - years, goal: 'fitness', level: 'beginner', trained_lately: false, program_from: today,
    place: 'gym', equipment: [], days_per_week: count, minutes: MINUTES, split: null, push_start: null,
  }, null, { today, workouts: [] });
  if (program.status !== 'ready') return null;
  const week = fitnessWeek(program.workouts, count);
  const { exercises } = week[picked];
  return (
    <>
      <div className="preview__week">
        <h2>{t('Kështu duket programi yt')}</h2>
        <p>{t('Shembull: fitnes, {age} vjeç, fillestar, në palestër', { age: years })}</p>
        <div role="group" data-pairs={count === 2 || count === 4} aria-label={t('Kështu duket programi yt')}>
          {week.map((workout, i) => (
            <button key={days[i]} type="button" aria-pressed={i === picked} onClick={() => setPicked(i)}><small>{weekdays[days[i]]}</small><b>{workout.name}</b></button>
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
        ) : <p>{t('Ec shpejt {minutes} minuta.', { minutes: MINUTES })}</p>}
        <p className="preview__checked"><Icon name="check" />{t('Programet i kontrollon një specialist i forcës dhe kondicionit.')}</p>
      </div>
    </>
  );
}
