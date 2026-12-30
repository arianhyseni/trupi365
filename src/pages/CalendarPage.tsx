import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import calendar from '../assets/objects/calendar.webp';
import yearRing from '../assets/objects/year.webp';
import { FormError, FormPage } from '../components/FormParts';
import { Icon } from '../components/Icon';
import { Poster } from '../components/Poster';
import { Rich } from '../components/Rich';
import { feelingNames } from '../data/aerobicsProgram';
import { isActivity } from '../data/activities';
import { isExtra, shortWeekdays, weekdays, workoutName } from '../data/plans';
import { addDays, addMonths, formatDate, monthNames, partsOf, todayIso, toIso, weekdayOf } from '../lib/date';
import { trainedDays, weekStart, weekStreak } from '../lib/streak';
import { distanceText, isClass, type SavedWorkout } from '../lib/training';
import { isFromWatch } from '../lib/watch';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { daysToTrain } from '../lib/ownProgram';
import { t } from '../i18n';

export function CalendarPage() {
  const { account } = useAccount({ remembered: true });
  const { workouts, error } = useWorkouts({ remembered: true });
  const { state } = useLocation() as { state: { saved?: string; month?: string } | null };
  useSportColor(account?.profile?.sport);
  useRoom('calendar');
  if (error) return <FormPage title={t('Kalendari')}><FormError message={error} /></FormPage>;
  if (!workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  return (
    <>
      <title>{t('Kalendari, Trupi365')}</title>
      <p role="status" className={state?.saved ? 'history__saved' : 'visually-hidden'}>{state?.saved && <Rich text="<b>U ruajt:</b> {saved}" values={{ saved: state.saved }} />}</p>
      <History workouts={workouts} start={state?.month ?? todayIso()}>
        {account?.profile && <Streak dates={workouts.filter((w) => !isExtra(w.name)).map((w) => w.performed_on)} daysPerWeek={daysToTrain(account.own, account.profile, account.health, { today: todayIso(), workouts })} />}
      </History>
    </>
  );
}

function Streak({ dates, daysPerWeek }: { dates: string[]; daysPerWeek: number }) {
  const today = todayIso();
  const weeks = weekStreak(dates, daysPerWeek, today);
  const days = trainedDays(dates, weekStart(today));
  return (
    <p className="streak">
      {weeks > 0 && <b>{weeks} {weeks === 1 ? t('javë e plotë') : t('javë të plota radhazi')}</b>}
      {days >= daysPerWeek ? t('Këtë javë: {days} nga {daysPerWeek} ditë. E plotë!', { days, daysPerWeek }) : t('Këtë javë: {days} nga {daysPerWeek} ditë', { days, daysPerWeek })}
    </p>
  );
}

/** The letter of a workout such as "Trup i plotë A", or nothing. */
const letterOf = (name: string) => / ([A-Z])$/.exec(name)?.[1];

const Mark = ({ workout }: { workout: SavedWorkout }) => {
  const letter = letterOf(workoutName(workout.name));
  return <em>{letter ?? <Icon name={isExtra(workout.name) ? 'plus' : 'check'} />}</em>;
};

function History({ workouts, start, children }: { workouts: SavedWorkout[]; start: string; children: ReactNode }) {
  const today = todayIso();
  const [first, setFirst] = useState(() => `${start.slice(0, 7)}-01`);
  const { year, month } = partsOf(first);
  const days = Array.from({ length: partsOf(toIso(year, month + 1, 0)).day }, (_, i) => addDays(first, i));
  const inMonth = workouts.filter((w) => w.performed_on.startsWith(first.slice(0, 7)));
  const [picked, setPicked] = useState<string | null>(null);
  /** The day below the month: the pressed one, or the last one with a workout. */
  const chosen = inMonth.some((w) => w.performed_on === picked) ? picked : inMonth.map((w) => w.performed_on).sort().at(-1);
  const inYear = workouts.filter((w) => w.performed_on.startsWith(String(year)) && !isExtra(w.name)).length;

  return (
    <div className="cal">
      <Poster title={t('Kalendari')} image={calendar} hero={inMonth.length} className="cal__poster" size={[370, 760]} out={[160, 330]}>
        <p>{t('stërvitje në muaj')}</p>
        {children}
        <Link className="cal__year" to="/viti"><img src={yearRing} alt="" />{t('Viti')}: {inYear}</Link>
      </Poster>
      <section className="cal__month">
        <div className="cal__top">
          <h2 aria-live="polite">{monthNames[month]} {year}</h2>
          <button type="button" aria-label={t('Muaji i kaluar')} onClick={() => setFirst(addMonths(first, -1))}><Icon name="back" /></button>
          <button type="button" aria-label={t('Muaji tjetër')} disabled={addMonths(first, 1) > today} onClick={() => setFirst(addMonths(first, 1))}><Icon name="next" /></button>
          <Link className="button button--accent" to="/kalendari/shto"><Icon name="plus" />{t('Shto stërvitje')}</Link>
        </div>
        <div className="cal__names" aria-hidden="true">{shortWeekdays.map((name) => <span key={name}>{name}</span>)}</div>
        <ul className="keys">
          {days.map((date, i) => {
            const ofDay = inMonth.filter((w) => w.performed_on === date);
            const done = ofDay.find((w) => !isExtra(w.name)) ?? ofDay[0];
            const label = `${weekdays[weekdayOf(date)]}, ${formatDate(date)}`;
            const now = date === today ? 'date' : undefined;
            return (
              <li key={date} style={i === 0 ? { gridColumnStart: weekdayOf(date) + 1 } : undefined}>
                {date > today ? <span className="key">{i + 1}</span>
                  : done ? <button type="button" className="key is-done" aria-current={now} aria-pressed={date === chosen} aria-label={`${label}: ${workoutName(done.name)}`} onClick={() => setPicked(date)}>{i + 1}<Mark workout={done} /></button>
                    : <Link className="key" to={`/kalendari/shto?data=${date}`} aria-current={now} aria-label={t('{label}: shto stërvitje', { label })}>{i + 1}{now && <small>{t('Sot')}</small>}</Link>}
              </li>
            );
          })}
        </ul>
        {/* A new day comes in with a small move, so that the change is seen. */}
        <ul className="cal__day" key={chosen} aria-live="polite">
          {inMonth.filter((w) => w.performed_on === chosen).map((w) => {
            const sets = w.exercises.reduce((sum, e) => sum + (e.kind === 'clock' ? 0 : e.sets.length), 0);
            return (
              <li key={w.id}>
                <Mark workout={w} />
                <span>
                  <b>{workoutName(w.name)}</b>
                  <small>{weekdays[weekdayOf(w.performed_on)]}, {formatDate(w.performed_on)}</small>
                  <small>{[isFromWatch(w) ? t('Nga ora') : isExtra(w.name) && t('Shtesë'), !isClass(w) && !isActivity(w.name) && (w.exercises.length === 1 ? t('1 ushtrim') : t('{exercises} ushtrime', { exercises: w.exercises.length })), sets > 0 && t('{sets} seri', { sets }), w.feeling && feelingNames[w.feeling], isActivity(w.name) && w.exercises[0]?.sets[0]?.meters && distanceText(w.exercises[0].sets[0].meters), w.minutes && `${w.minutes}\u00a0min`].filter(Boolean).join(', ')}</small>
                </span>
                <div>
                  <Link className="button button--quiet button--small" to={`/kalendari/${w.id}/permbledhja`} aria-label={t('Hape stërvitjen: {name}, {date}', { name: workoutName(w.name), date: formatDate(w.performed_on) })}>{t('Hape')}</Link>
                  <Link className="button button--quiet button--small" to={`/kalendari/${w.id}`} aria-label={t('Ndrysho {name}, {performed_on}', { name: workoutName(w.name), performed_on: formatDate(w.performed_on) })}><Icon name="edit" />{t('Ndrysho')}</Link>
                </div>
              </li>
            );
          })}
          {inMonth.length === 0 && <li className="muted">{t('Asnjë stërvitje e shënuar në këtë muaj.')}</li>}
        </ul>
        <Link className="button button--quiet cal__report" to={month === partsOf(today).month && year === partsOf(today).year ? '/progresi/muaji' : `/progresi/muaji?muaji=${first.slice(0, 7)}`}><Icon name="progress" />{t('Raporti i muajit')}</Link>
        <div className="cal__more">
          <Link className="button" data-colors="year" to="/viti"><Icon name="year" />{t('Viti')}: {inYear}</Link>
          <Link className="button button--accent" to="/kalendari/shto"><Icon name="plus" />{t('Shto stërvitje')}</Link>
        </div>
      </section>
    </div>
  );
}
