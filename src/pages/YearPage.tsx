import { memo, useMemo, useState, type PointerEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import ring from '../assets/objects/year.webp';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import { Choice } from '../components/Choice';
import { FormError, FormPage } from '../components/FormParts';
import { YearCard } from '../components/YearCard';
import { weekdays, workoutName } from '../data/plans';
import { formatDate, monthNames, todayIso, weekdayOf } from '../lib/date';
import type { SavedWorkout } from '../lib/training';
import { totalNumber, useUnit } from '../lib/units';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { GRID, mayShareYear, spotsOf, summaryOf, yearDays, yearsOf, type DayKind, type Spot, type YearDay } from '../lib/year';
import { labelOf } from '../lib/yearCard';
import { t } from '../i18n';
import { TopList } from './ReportPages';

/** The year as the number 365, with one square for each day. */
export function YearPage() {
  const { account } = useAccount({ remembered: true });
  const { workouts, error } = useWorkouts({ remembered: true });
  useSportColor(account?.profile?.sport);
  useRoom('calendar');
  if (error) return <FormPage title={t('Viti')}><FormError message={error} /></FormPage>;
  if (!workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  return <Years workouts={workouts} />;
}

/** One year at a time. The year is in the address, so the way back from a workout leads to the same one. */
function Years({ workouts }: { workouts: SavedWorkout[] }) {
  const [today] = useState(todayIso);
  const [params, setParams] = useSearchParams();
  const years = useMemo(() => yearsOf(workouts, today), [workouts, today]);
  const asked = Number(params.get('viti'));
  const year = years.includes(asked) ? asked : years[0];

  return (
    <section className="year">
      <title>{t('Viti, Trupi365')}</title>
      <div className="poster year__poster">
        <img src={ring} alt="" />
        <h1>{t('Viti')}</h1>
        {years.length > 1 && (
          <Choice
            label={t('Zgjidh vitin')} hideLabel options={years.map((y) => ({ value: y, label: String(y) }))} value={year}
            onChange={(y) => setParams(y === years[0] ? {} : { viti: String(y) }, { replace: true })}
          />
        )}
        <Year key={year} year={year} today={today} workouts={workouts} />
      </div>
    </section>
  );
}

/** The size of a square, with the air around it, and without. */
const CELL = 10;
const SQUARE = 8.8;

const Squares = memo(({ days, spots }: { days: YearDay[]; spots: Spot[] }) => spots.map(({ x, y }, i) => (
  <rect key={days[i].date} data-kind={days[i].kind} x={x * CELL} y={y * CELL} width={SQUARE} height={SQUARE} rx="2" />
)));

const kindNames: Record<DayKind, string> = { trained: t('30 minuta e më shumë'), short: t('Më shkurt'), rest: t('Pushim'), ahead: t('Ditët që vijnë') };

/** A month with this many workouts always fills its bar, so one workout stays a small one. */
const FULL_MONTH = 12;
const BAR_HEIGHT = 60;

function Year({ year, today, workouts }: { year: number; today: string; workouts: SavedWorkout[] }) {
  const days = useMemo(() => yearDays(workouts, today, year), [workouts, today, year]);
  const spots = useMemo(() => spotsOf(days.length), [days]);
  const summary = useMemo(() => summaryOf(days), [days]);
  // The last day that can be chosen: today, or 31 December of an earlier year.
  const now = useMemo(() => days.filter((d) => d.kind !== 'ahead').length, [days]);
  // The last workout says more than an empty day.
  const [day, setDay] = useState(() => (days.findLastIndex((d) => d.workouts.length > 0) + 1) || now);
  const [sharing, setSharing] = useState(false);
  const unit = useUnit();

  const { date, workouts: done } = days[day - 1];
  const spot = spots[day - 1];
  const minutes = done.reduce((sum, w) => sum + (w.minutes ?? 0), 0);
  const names = done.map((w) => workoutName(w.name)).join(', ');
  const what = done.length ? [names, minutes > 0 && `${minutes}\u00a0min`].filter(Boolean).join(', ') : date === today ? t('Sot') : t('Pushim');
  const when = `${weekdays[weekdayOf(date)]}, ${formatDate(date)}`;
  const most = Math.max(FULL_MONTH, ...summary.months);

  const slide = (e: PointerEvent<SVGSVGElement>) => {
    if (!e.isPrimary || (e.type === 'pointermove' && !e.buttons)) return;
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * GRID.width - 0.5;
    const y = ((e.clientY - box.top) / box.height) * GRID.height - 0.5;
    const far = spots.slice(0, now).map((s) => (s.x - x) ** 2 + (s.y - y) ** 2);
    setDay(far.indexOf(Math.min(...far)) + 1);
  };

  return (
    <>
      <div className="year__columns">
        <div>
          <div className="year__count">
            <b>{summary.workouts}</b>
            <p>{labelOf(t('{count} stërvitje', { count: summary.workouts }))}<span>{t('në vitin {year}', { year })}</span></p>
          </div>
          <svg className="year__number" viewBox={`0 0 ${GRID.width * CELL - 1} ${GRID.height * CELL - 1}`} role="img" aria-label={t('Viti {year} si numri 365, me një katror për çdo ditë', { year })} onPointerDown={slide} onPointerMove={slide}>
            <Squares days={days} spots={spots} />
            <rect className="year__chosen" x={spot.x * CELL} y={spot.y * CELL} width={SQUARE} height={SQUARE} rx="2" />
          </svg>
        </div>
        <div>
          <div>
            <div className="year__day">
              <p aria-live="polite"><b>{what}</b><span>{when}</span></p>
              {done.length > 0 && <Link className="button button--quiet" to={`/kalendari/${done[0].id}`} aria-label={t('Hape stërvitjen: {name}, {date}', { name: workoutName(done[0].name), date: formatDate(date) })}>{t('Hape')}</Link>}
            </div>
            <label className="year__slider">
              {t('Rrëshqit nëpër vit')}
              <input type="range" min={1} max={now} value={day} aria-valuetext={`${when}: ${what}`} onChange={(e) => setDay(Number(e.target.value))} />
            </label>
          </div>
          {summary.workouts === 0 && <p className="muted">{t('Stërvitja e parë ndez katrorin e parë.')}</p>}
          <ul className="year__months" aria-label={t('Stërvitje sipas muajve')}>
            {summary.months.map((count, m) => (
              <li key={monthNames[m]}>
                <span className="visually-hidden">{monthNames[m]}: {count}</span>
                {count > 0 && <b aria-hidden="true">{count}</b>}
                <i data-any={count > 0} style={{ height: (count / most) * BAR_HEIGHT }} />
                <span className="year__month" aria-hidden="true">{monthNames[m]}</span>
              </li>
            ))}
          </ul>
          {summary.kg > 0 && <p className="year__kg"><b>{totalNumber(summary.kg)}<small> {unit}</small></b><span>{t('të ngritura në vitin {year}', { year })}</span></p>}
          {summary.top.length > 0 && <div className="year__top"><h2>{t('Ushtrimet më të shpeshta')}</h2><TopList top={summary.top} /></div>}
          <ul className="year__key">
            {(Object.keys(kindNames) as DayKind[]).filter((kind) => kind !== 'ahead' || now < days.length).map((kind) => <li key={kind}><i data-kind={kind} />{kindNames[kind]}</li>)}
          </ul>
          {mayShareYear(today, summary, year) && <button type="button" className="button button--accent button--big" onClick={() => setSharing(true)}>{t('Viti im si foto')}</button>}
        </div>
      </div>
      {sharing && <YearCard days={days} summary={summary} onClose={() => setSharing(false)} />}
    </>
  );
}
