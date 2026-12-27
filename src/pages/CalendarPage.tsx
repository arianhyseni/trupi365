import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import { FormError, FormPage } from '../components/FormParts';
import { CalendarTabs } from '../components/CalendarTabs';
import { Rich } from '../components/Rich';
import { feelingNames } from '../data/aerobicsProgram';
import { isExtra, shortWeekdays, weekdays, workoutName } from '../data/plans';
import { addDays, addMonths, formatDate, monthNames, partsOf, todayIso, toIso, weekdayOf } from '../lib/date';
import { trainedDays, weekStart, weekStreak } from '../lib/streak';
import { isClass, type SavedWorkout } from '../lib/training';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { daysToTrain } from '../lib/ownProgram';
import { t } from '../i18n';

export function CalendarPage() {
  const { account } = useAccount();
  const { workouts, error } = useWorkouts();
  const { state } = useLocation() as { state: { saved?: string; month?: string } | null };
  useSportColor(account?.profile?.sport);
  useRoom('calendar');
  if (error) return <FormPage title={t('Kalendari')}><FormError message={error} /></FormPage>;
  if (!workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  return (
    <section className="history gutter">
      <title>{t('Kalendari, Trupi365')}</title>
      <div className="container">
        <h1 className="visually-hidden">{t('Kalendari')}</h1>
        <CalendarTabs />
        <p role="status" className={state?.saved ? 'history__saved' : undefined}>{state?.saved && <Rich text="<b>U ruajt:</b> {saved}" values={{ saved: state.saved }} />}</p>
        {account?.profile && <Streak dates={workouts.filter((w) => !isExtra(w.name)).map((w) => w.performed_on)} daysPerWeek={daysToTrain(account.own, account.profile, account.health, { today: todayIso(), workouts })} />}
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
        {weeks === 1 ? t('javë e plotë') : t('javë të plota radhazi')}
        <span>{days >= daysPerWeek ? t('Këtë javë: {days} nga {daysPerWeek} ditë. E plotë!', { days, daysPerWeek }) : t('Këtë javë: {days} nga {daysPerWeek} ditë', { days, daysPerWeek })}</span>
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
      <div className="month">
        <div className="calendar__top">
          <button type="button" aria-label={t('Muaji i kaluar')} onClick={() => setFirst(addMonths(first, -1))}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6" /></svg>
          </button>
          <h2 aria-live="polite">{monthNames[month]} {year}</h2>
          <button type="button" aria-label={t('Muaji tjetër')} disabled={addMonths(first, 1) > today} onClick={() => setFirst(addMonths(first, 1))}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" /></svg>
          </button>
        </div>
        <div className="calendar__names" aria-hidden="true">{shortWeekdays.map((name) => <span key={name}>{name}</span>)}</div>
        <ul className="month__days">
          {days.map((date, i) => {
            const ofDay = inMonth.filter((w) => w.performed_on === date);
            const done = ofDay.find((w) => !isExtra(w.name)) ?? ofDay[0];
            const label = `${weekdays[weekdayOf(date)]}, ${formatDate(date)}`;
            return (
              <li key={date} style={i === 0 ? { gridColumnStart: weekdayOf(date) + 1 } : undefined}>
                {date > today ? <span>{i + 1}</span> : (
                  <Link
                    to={done ? `/kalendari/${done.id}` : `/kalendari/shto?data=${date}`} className={done ? 'is-done' : undefined}
                    aria-current={date === today ? 'date' : undefined} aria-label={done ? `${label}: ${workoutName(done.name)}` : t('{label}: shto stërvitje', { label })}
                  >
                    {i + 1}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
        <p>{t('Prek një ditë për ta hapur ose për ta shtuar.')}</p>
      </div>

      <div>
        <div className="panel-title">
          <h2>{t('Stërvitjet')}</h2>
          <span>{t('{count} stërvitje këtë muaj', { count: inMonth.length })}</span>
        </div>
        {inMonth.length > 0 ? (
          <ul className="day-list">
            {inMonth.map((w) => {
              const sets = w.exercises.reduce((sum, e) => sum + (e.kind === 'clock' ? 0 : e.sets.length), 0);
              const timeOnly = isClass(w);
              return (
                <li key={w.id}>
                  <span>
                    <b>{workoutName(w.name)}</b>
                    <small>{weekdays[weekdayOf(w.performed_on)]}, {formatDate(w.performed_on)}</small>
                    <small>{[isExtra(w.name) && t('Shtesë'), !timeOnly && (w.exercises.length === 1 ? t('1 ushtrim') : t('{exercises} ushtrime', { exercises: w.exercises.length })), sets > 0 && t('{sets} seri', { sets }), w.feeling && feelingNames[w.feeling], w.minutes && `${w.minutes}\u00a0min`].filter(Boolean).join(', ')}</small>
                  </span>
                  <Link className="history__open" to={`/kalendari/${w.id}`} aria-label={t('Ndrysho {name}, {performed_on}', { name: workoutName(w.name), performed_on: formatDate(w.performed_on) })}>{t('Ndrysho')}</Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted">{t('Asnjë stërvitje e shënuar në këtë muaj.')}</p>
        )}
        <div className="form__buttons">
          <Link className="button button--quiet" to="/kalendari/shto">{t('Shto stërvitje të kaluar')}</Link>
        </div>
      </div>
    </div>
  );
}
