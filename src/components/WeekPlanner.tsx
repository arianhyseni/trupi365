import { useState } from 'react';
import { exercises } from '../data/exercises';
import type { Sex } from '../data/muscles';
import { plans, trainingDays, weekdays, workouts, type DaysPerWeek, type Place } from '../data/plans';
import { formatNumber } from '../lib/text';
import { LOW_SETS, muscleLevels, weeklyOverview } from '../lib/volume';
import { BodyMap } from './BodyMap';
import { Choice, sexOptions } from './Choice';

const placeOptions = [
  { value: 'home', label: 'Shtëpi' },
  { value: 'gym', label: 'Palestër' },
  { value: 'swim', label: 'Palestër dhe not' },
] as const;

const dayOptions = [
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
] as const;

/** Sets that give a muscle its full color, for one week and for one day. */
const FULL_WEEK = 12;
const FULL_DAY = 6;
/** Sets that fill a bar in the list. */
const FULL_BAR = 14;

export function WeekPlanner() {
  const [sex, setSex] = useState<Sex>('f');
  const [place, setPlace] = useState<Place>('home');
  const [days, setDays] = useState<DaysPerWeek>(3);
  const [day, setDay] = useState<number | null>(null);

  const plan = plans[place][days];
  const workoutOn = (weekday: number) => {
    const slot = trainingDays[days].indexOf(weekday);
    return slot < 0 ? null : workouts[plan[slot]];
  };
  const selected = day === null ? null : workoutOn(day);
  const weekIds = plan.flatMap((id) => workouts[id].exercises);
  const levels = day === null ? muscleLevels(weekIds, FULL_WEEK) : muscleLevels(selected?.exercises ?? [], FULL_DAY);

  const overview = weeklyOverview(weekIds);
  const forgotten = overview.filter((m) => m.sets < LOW_SETS).map((m) => m.name.toLowerCase());

  return (
    <section id="kreu" className="hero gutter">
      <div className="hero__columns">
        <div className="hero__intro">
          <h1>Java jote, e vizatuar në trup</h1>
          <p>Zgjidh ku stërvitesh dhe sa ditë ke. Trupi tregon cilët muskuj punojnë, sa punojnë dhe cilët i ke harruar.</p>
          <div className="hero__choices">
            <Choice onDark label="Trupi" options={sexOptions} value={sex} onChange={setSex} />
            <Choice onDark label="Ku stërvitesh" options={placeOptions} value={place} onChange={(v) => { setPlace(v); setDay(null); }} />
            <Choice onDark label="Ditë në javë" options={dayOptions} value={days} onChange={(v) => { setDays(v); setDay(null); }} />
          </div>
        </div>

        <div className="hero__body">
          <div className="body-pair">
            <BodyMap sex={sex} side="front" levels={levels} />
            <BodyMap sex={sex} side="back" levels={levels} />
          </div>
          <div className="heat-key">Pak<span aria-hidden="true" />Shumë seri</div>
        </div>

        <div className="hero__panel" aria-live="polite">
          {day === null ? (
            <>
              <PanelTitle title="Seri për muskul" note="gjithë java" />
              <ul className="muscle-bars">
                {overview.map((m) => (
                  <li key={m.id} className={m.sets < LOW_SETS ? 'is-low' : undefined}>
                    <span>{m.name}</span>
                    <span className="muscle-bars__track" aria-hidden="true">
                      <span style={{ width: `${Math.min(100, (m.sets / FULL_BAR) * 100)}%` }} />
                    </span>
                    <b>{formatNumber(m.sets)}</b>
                  </li>
                ))}
              </ul>
              <p>
                {forgotten.length ? `Pak punë këtë javë: ${forgotten.join(', ')}.` : 'Asnjë muskul i harruar këtë javë.'}
                {place === 'swim' && ' Noti ngjyros trupin, por nuk numërohet si seri.'}
              </p>
            </>
          ) : selected ? (
            <>
              <PanelTitle title={selected.name} note={weekdays[day]} />
              <ul className="day-list">
                {selected.exercises.map((id) => (
                  <li key={id}>
                    <span><b>{exercises[id].name}</b><small>{exercises[id].equipment}</small></span>
                    <b>{exercises[id].dose}</b>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <PanelTitle title={weekdays[day]} />
              <p className="muted">Ditë pushimi. Ecje e lehtë, gjumë dhe ushqim i mirë. Muskuli rritet kur pushon.</p>
            </>
          )}
        </div>
      </div>

      <div className="week" role="group" aria-label="Zgjidh ditën">
        <button type="button" className="is-training" aria-pressed={day === null} onClick={() => setDay(null)}>
          <span>Përmbledhje</span><b>E gjithë java</b>
        </button>
        {weekdays.map((name, i) => {
          const workout = workoutOn(i);
          return (
            <button key={name} type="button" className={workout ? 'is-training' : undefined} aria-pressed={day === i} onClick={() => setDay(i)}>
              <span>{name}</span><b>{workout?.name ?? 'Pushim'}</b>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function PanelTitle({ title, note }: { title: string; note?: string }) {
  return (
    <div className="panel-title">
      <h2>{title}</h2>
      {note && <span>{note}</span>}
    </div>
  );
}
