import { useId, useState } from 'react';
import plates from '../assets/objects/program.webp';
import { oneRepMax, workingWeight } from '../lib/oneRepMax';
import { formatNumber } from '../lib/text';
import { t } from '../i18n';

const zones = [
  { percent: 95, reps: 2 },
  { percent: 90, reps: 4 },
  { percent: 85, reps: 6 },
  { percent: 80, reps: 8 },
  { percent: 75, reps: 10 },
  { percent: 70, reps: 12 },
];

export function OneRepMax() {
  const [kg, setKg] = useState('60');
  const [reps, setReps] = useState('8');
  const id = useId();
  const max = oneRepMax(Number(kg), Number(reps));

  return (
    <div className="calculator">
      <img src={plates} alt="" loading="lazy" />
      <h2 className="title">{t('Sa është maksimumi yt?')}</h2>
      <p>{t('Shkruaj peshën dhe sa përsëritje bëre. Llogaritet me formulën Epley, pa pasur nevojë ta provosh maksimumin.')}</p>
      <div className="calculator__form">
        <div className="field field--big">
          <label htmlFor={`${id}-kg`}>{t('Pesha (kg)')}</label>
          <input id={`${id}-kg`} type="number" inputMode="decimal" min="1" max="500" step="any" value={kg} onChange={(e) => setKg(e.target.value)} />
        </div>
        <div className="field field--big">
          <label htmlFor={`${id}-reps`}>{t('Përsëritje (1 deri 12)')}</label>
          <input id={`${id}-reps`} type="number" inputMode="numeric" min="1" max="12" value={reps} onChange={(e) => setReps(e.target.value)} />
        </div>
        <div className="calculator__max" role="status">
          <span>{t('Maksimumi')}</span>
          <b>{max === null ? '–' : `${Math.round(max)} kg`}</b>
        </div>
      </div>
      <ul className="calculator__zones">
        {zones.map((z) => (
          <li key={z.percent}>
            <b>{max === null ? '–' : `${formatNumber(workingWeight(max, z.percent))} kg`}</b>
            <span>{t('{percent}%, rreth {reps} përs.', { percent: z.percent, reps: z.reps })}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
