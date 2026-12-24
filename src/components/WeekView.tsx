import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { exerciseDetails } from '../data/exerciseDetails';
import { exercises } from '../data/exercises';
import type { Sex } from '../data/muscles';
import { plans, shortWeekdays, trainingDays, weekdays, workouts, type DaysPerWeek, type Place } from '../data/plans';
import { formatNumber } from '../lib/text';
import { LOW_SETS, muscleLevels, weeklyOverview } from '../lib/volume';
import { BodyMap } from './BodyMap';

/** Sets that give a muscle its full color, for one week and for one day. */
const FULL_WEEK = 12;
const FULL_DAY = 6;
/** Sets that fill a bar in the list. */
const FULL_BAR = 14;

interface Props {
  sex: Sex;
  place: Place;
  days: DaysPerWeek;
  /** The heading above the days. */
  children: ReactNode;
}

/** A training week drawn on the body, with one button per day. */
export function WeekView({ sex, place, days, children }: Props) {
  const planKey = `${place}-${days}`;
  const [picked, setPicked] = useState<{ planKey: string; day: number | null }>({ planKey, day: null });
  // A day picked in another plan no longer counts.
  const day = picked.planKey === planKey ? picked.day : null;
  const pick = (value: number | null) => setPicked({ planKey, day: value });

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
    <section className="my-week gutter">
      <div className="container">
        {children}
        <div className="week" role="group" aria-label="Zgjidh ditën">
          <button type="button" className="week__all" aria-pressed={day === null} onClick={() => pick(null)}>Gjithë java</button>
          {weekdays.map((name, i) => {
            const workout = workoutOn(i);
            return (
              <button key={name} type="button" className={workout ? 'is-training' : undefined} aria-pressed={day === i} aria-label={`${name}, ${workout?.name ?? 'Pushim'}`} onClick={() => pick(i)}>
                {shortWeekdays[i]}
              </button>
            );
          })}
        </div>
        <div className="halves">
          <div className="my-week__body">
            <div className="body-pair">
              <BodyMap sex={sex} side="front" levels={levels} />
              <BodyMap sex={sex} side="back" levels={levels} />
            </div>
            <div className="heat-key">Pak<span aria-hidden="true" />Shumë seri</div>
          </div>

          <div className="card" aria-live="polite">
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
                      <span><b>{exerciseDetails[exercises[id].slug] ? <Link to={`/ushtrimet/${exercises[id].slug}`}>{exercises[id].name}</Link> : exercises[id].name}</b><small>{exercises[id].equipment}</small></span>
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
