import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Sex } from '../data/muscles';
import { shortWeekdays, trainingDays, weekdays, type DaysPerWeek } from '../data/plans';
import { formatNumber } from '../lib/text';
import { LOW_SETS, muscleLevels, weeklyOverview } from '../lib/volume';
import type { WeekWorkout } from '../lib/week';
import { BodyMap } from './BodyMap';
import { ExerciseName } from './ExerciseName';

/** Sets that give a muscle its full color, for one week and for one day. */
const FULL_WEEK = 12;
const FULL_DAY = 6;
/** Sets that fill a bar in the list. */
const FULL_BAR = 14;

interface Props {
  sex: Sex;
  days: DaysPerWeek;
  /** One workout for each training day. */
  workouts: WeekWorkout[];
  /** Advice under the exercises of a day, for a personal program. */
  advice?: string;
  /** The button that starts a workout. */
  start?: (workout: WeekWorkout) => ReactNode;
  /** The heading above the days. */
  children: ReactNode;
}

/** Today's workout, or the next one. 0 is Monday. */
function nextTrainingDay(days: DaysPerWeek): number {
  const today = (new Date().getDay() + 6) % 7;
  return trainingDays[days].find((d) => d >= today) ?? trainingDays[days][0];
}

/** A training week drawn on the body, with one button per day. */
export function WeekView({ sex, days, workouts, advice, start, children }: Props) {
  /** The chosen weekday, or null for the whole week. */
  const [day, pick] = useState<number | null>(() => nextTrainingDay(days));

  const workoutOn = (weekday: number): WeekWorkout | undefined => workouts[trainingDays[days].indexOf(weekday)];
  const selected = day === null ? undefined : workoutOn(day);
  const allExercises = workouts.flatMap((w) => w.exercises);
  const levels = day === null ? muscleLevels(allExercises, FULL_WEEK) : muscleLevels(selected?.exercises ?? [], FULL_DAY);

  const overview = weeklyOverview(allExercises);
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
                {/* Members can't change a personal program, so it doesn't point out what they train less. */}
                {!advice && <p>
                  {forgotten.length ? `Pak punë këtë javë: ${forgotten.join(', ')}.` : 'Asnjë muskul i harruar këtë javë.'}
                  {allExercises.some((e) => e.sets === 0) && ' Noti ngjyros trupin, por nuk numërohet si seri.'}
                </p>}
              </>
            ) : selected ? (
              <>
                <PanelTitle title={selected.name} note={weekdays[day]} />
                {selected.intro.map((line) => <p key={line} className="day-intro">{line}</p>)}
                {start?.(selected)}
                <ul className="day-list">
                  {selected.exercises.map((e) => (
                    <li key={e.name}>
                      <span><b>{e.link ? <Link to={e.link}><ExerciseName name={e.name} /></Link> : <ExerciseName name={e.name} />}</b>{e.detail && <small>{e.detail}</small>}</span>
                      <b>{e.dose}</b>
                    </li>
                  ))}
                </ul>
                {advice && <p>{advice}</p>}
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
