import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import { FormError, FormPage } from '../components/FormParts';
import { shortWeekdays, weekdays } from '../data/plans';
import { addDays, addMonths, formatDate, monthNames, partsOf, todayIso, toIso, weekdayOf } from '../lib/date';
import { trainedDays, weekStart, weekStreak } from '../lib/streak';
import type { SavedWorkout } from '../lib/training';
import { useSportColor } from '../lib/useSportColor';

export function CalendarPage() {
  const { account } = useAccount();
  const { workouts, error } = useWorkouts();
  const { state } = useLocation() as { state: { saved?: string; month?: string } | null };
  useSportColor(account?.profile?.sport);
  if (error) return <FormPage title="Kalendari"><FormError message={error} /></FormPage>;
  if (!workouts) return <p className="page-status" role="status">Po hapet…</p>;
  return (
    <section className="history gutter">
      <title>Kalendari, Trupi365</title>
      <div className="container">
        <h1 className="visually-hidden">Kalendari</h1>
        <p role="status" className={state?.saved ? 'history__saved' : undefined}>{state?.saved && <><b>U ruajt:</b> {state.saved}</>}</p>
        {account?.profile && <Streak dates={workouts.map((w) => w.performed_on)} daysPerWeek={account.profile.days_per_week} />}
        <History workouts={workouts} start={state?.month ?? todayIso()} />
      </div>
    </section>
  );
}

function Streak({ dates, daysPerWeek }: { dates: string[]; daysPerWeek: number }) {
  const today = todayIso();
  const weeks = weekStreak(dates, daysPerWeek, today);
  const days = trainedDays(dates, weekStart(today));
  return (
    <div className="streak">
      <b>{weeks}</b>
      <p>
        {weeks === 1 ? 'javë e plotë' : 'javë të plota radhazi'}
        <span>Këtë javë: {days} nga {daysPerWeek} ditë{days >= daysPerWeek ? '. E plotë!' : ''}</span>
      </p>
    </div>
  );
}

function History({ workouts, start }: { workouts: SavedWorkout[]; start: string }) {
  const today = todayIso();
  const [first, setFirst] = useState(() => `${start.slice(0, 7)}-01`);
  const { year, month } = partsOf(first);
  const days = Array.from({ length: partsOf(toIso(year, month + 1, 0)).day }, (_, i) => addDays(first, i));
  const inMonth = workouts.filter((w) => w.performed_on.startsWith(first.slice(0, 7)));

  return (
    <div className="history__columns">
      <div className="card month">
        <div className="calendar__top">
          <button type="button" aria-label="Muaji i kaluar" onClick={() => setFirst(addMonths(first, -1))}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6" /></svg>
          </button>
          <h2 aria-live="polite">{monthNames[month]} {year}</h2>
          <button type="button" aria-label="Muaji tjetër" disabled={addMonths(first, 1) > today} onClick={() => setFirst(addMonths(first, 1))}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" /></svg>
          </button>
        </div>
        <div className="calendar__names" aria-hidden="true">{shortWeekdays.map((name) => <span key={name}>{name}</span>)}</div>
        <ul className="month__days">
          {days.map((date, i) => {
            const done = inMonth.find((w) => w.performed_on === date);
            const label = `${weekdays[weekdayOf(date)]}, ${formatDate(date)}`;
            return (
              <li key={date} style={i === 0 ? { gridColumnStart: weekdayOf(date) + 1 } : undefined}>
                {date > today ? <span>{i + 1}</span> : (
                  <Link
                    to={done ? `/kalendari/${done.id}` : `/kalendari/shto?data=${date}`} className={done ? 'is-done' : undefined}
                    aria-current={date === today ? 'date' : undefined} aria-label={done ? `${label}: ${done.name}` : `${label}: shto stërvitje`}
                  >
                    {i + 1}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
        <p>Prek një ditë për ta hapur stërvitjen ose për ta shtuar një që e ke harruar.</p>
      </div>

      <div>
        <div className="panel-title">
          <h2>Stërvitjet</h2>
          <span>{inMonth.length === 1 ? '1 stërvitje' : `${inMonth.length} stërvitje`} këtë muaj</span>
        </div>
        {inMonth.length > 0 ? (
          <ul className="day-list">
            {inMonth.map((w) => {
              const sets = w.exercises.reduce((sum, e) => sum + e.sets.length, 0);
              return (
                <li key={w.id}>
                  <span>
                    <b>{w.name}</b>
                    <small>{weekdays[weekdayOf(w.performed_on)]}, {formatDate(w.performed_on)}</small>
                    <small>{[w.exercises.length === 1 ? '1 ushtrim' : `${w.exercises.length} ushtrime`, `${sets} seri`, w.minutes && `${w.minutes}\u00a0min`].filter(Boolean).join(', ')}</small>
                  </span>
                  <Link className="history__open" to={`/kalendari/${w.id}`} aria-label={`Ndrysho ${w.name}, ${formatDate(w.performed_on)}`}>Ndrysho</Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted">Asnjë stërvitje e shënuar në këtë muaj.</p>
        )}
        <div className="form__buttons">
          <Link className="button button--quiet" to="/kalendari/shto">Shto stërvitje të kaluar</Link>
        </div>
      </div>
    </div>
  );
}
