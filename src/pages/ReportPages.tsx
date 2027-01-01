import { useState, type ReactNode } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import type { Profile } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import calendar from '../assets/objects/calendar.webp';
import legs from '../assets/objects/legs.webp';
import medal from '../assets/objects/medal.webp';
import { BodyMap } from '../components/BodyMap';
import { Choice } from '../components/Choice';
import { ExerciseName, exerciseName } from '../components/ExerciseName';
import { ExerciseStill } from '../components/ExerciseStill';
import { LoadProblem } from '../components/LoadProblem';
import { Icon } from '../components/Icon';
import { LineChart } from '../components/LineChart';
import { MuscleSets, PanelTitle } from '../components/MuscleSets';
import { BackTo, Poster } from '../components/Poster';
import { recordText } from '../components/RecordNote';
import { pages } from '../data/pages';
import { isLight } from '../data/activities';
import { workoutName } from '../data/plans';
import { addMonths, formatDate, monthNames, partsOf, todayIso } from '../lib/date';
import { bestMax, exerciseHistories, kgOf, recordsIn, type Best, type ExerciseHistory, type RecordKind, type Session } from '../lib/records';
import { balanceOf, monthOf, periodOf, recordsOf, topExercises, weekTotals, type Month, type Period } from '../lib/reports';
import { setText, type SavedWorkout } from '../lib/training';
import { readUnit, totalNumber, useUnit, weightText } from '../lib/units';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { muscleLevels } from '../lib/volume';
import { workedSets } from '../lib/weekDone';
import { t } from '../i18n';

const kgText = (kg: number) => `${totalNumber(kg)}\u00a0${readUnit()}`;
const inWeek = (monday: string) => t('Java që nis më {date}', { date: formatDate(monday) });

/** Loads what every report needs. */
function Report({ title, children }: { title: string; children: (workouts: SavedWorkout[], profile: Profile | null) => ReactNode }) {
  const { account, error } = useAccount({ remembered: true });
  const history = useWorkouts({ remembered: true });
  useSportColor(account?.profile?.sport);
  useRoom('progress');
  // The weights change with the unit.
  useUnit();
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={title} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  return (
    <section className="report">
      <title>{`${title}, Trupi365`}</title>
      {children(history.workouts, account.profile)}
    </section>
  );
}

const Nothing = () => (
  <div className="report__part">
    <p>{t('Këtu ende nuk ka asgjë. Mbushet vetë kur i ruan stërvitjet.')}</p>
    <Link className="button button--accent" to="/java-ime">{t('Hap javën time')}</Link>
  </div>
);

/* Records */

export const RecordsPage = () => <Report title={t('Rekordet')}>{(workouts) => <Records workouts={workouts} />}</Report>;

const FEW = 8;

function Records({ workouts }: { workouts: SavedWorkout[] }) {
  const today = todayIso();
  const [all, setAll] = useState(false);
  const exercises = exerciseHistories(workouts);
  // A week that has only begun would look like a fall, so it waits until it is over.
  const every = weekTotals(workouts, today);
  const weeks = every.length > 1 ? every.slice(0, -1) : every;
  const lifts = weeks.some((w) => w.kg > 0);
  return (
    <>
      <Poster title={t('Rekordet')} image={medal} hero={exercises.length} className="report__poster" size={[180, 330]} out={[-4, 40]}>
        <p>{t('ushtrime të shënuara')}</p>
        <BackTo page={pages.progress} />
      </Poster>
      {!exercises.length ? <Nothing /> : (
        <div className="report__parts">
          <div className="report__part">
            <PanelTitle title={lifts ? t('Pesha e ngritur në javë') : t('Seritë në javë')} />
            <LineChart
              label={lifts ? t('Pesha e ngritur në javë') : t('Seritë në javë')} when={inWeek}
              points={weeks.map((w) => ({ date: w.monday, value: lifts ? w.kg : w.sets }))} text={(value) => (lifts ? kgText(value) : t('{sets} seri', { sets: value }))}
            />
            {lifts && <p className="muted">{t('Pesha herë përsëritjet, për të gjitha seritë. Pesha llogaritet ashtu si e shënon.')}</p>}
          </div>
          <div className="report__part">
            <PanelTitle title={t('Më të mirat e tua')} />
            <ul className="day-list exercise-rows">
              {(all ? exercises : exercises.slice(0, FEW)).map((e) => {
                const [best] = bestsOf(e);
                return (
                  <li key={e.id}>
                    <Link to={`/progresi/ushtrimi/${e.id}`}><ExerciseStill id={e.id} /><span><ExerciseName id={e.id} name={e.name} /></span></Link>
                    {best && <span className="exercise-rows__dose"><b>{best.text}</b><small>{formatDate(best.date)}</small></span>}
                  </li>
                );
              })}
            </ul>
            {exercises.length > FEW && <button type="button" className="button button--quiet" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t('Vetëm të parat') : t('Të gjitha ushtrimet')}</button>}
          </div>
        </div>
      )}
    </>
  );
}

const bestNames: Record<RecordKind | 'max', string> = { kg: t('Pesha më e madhe'), max: t('Maksimumi i llogaritur'), reps: t('Më shumë përsëritje'), seconds: t('Koha më e gjatë') };

/** The best results in words, the most telling one first. */
function bestsOf({ best }: ExerciseHistory) {
  const words = (kind: RecordKind | 'max', { value, set }: Best) => (kind === 'max' ? weightText(value) : recordText({ kind, set }));
  return (['kg', 'max', 'reps', 'seconds'] as const).flatMap((kind) => {
    const own = best[kind];
    return own ? [{ kind, name: bestNames[kind], text: words(kind, own), date: own.date }] : [];
  });
}

/* One exercise */

export function ExerciseHistoryPage() {
  const { id = '' } = useParams();
  return (
    <Report title={exerciseName(id, t('Ushtrimi'))}>
      {(workouts) => {
        const history = exerciseHistories(workouts).find((e) => e.id === id);
        return history ? <OneExercise history={history} workouts={workouts} /> : <Navigate to="/progresi/rekordet" replace />;
      }}
    </Report>
  );
}

type Line = 'max' | 'kg' | 'total' | 'reps' | 'seconds';

const lineNames: Record<Line, string> = { max: t('Maksimumi'), kg: t('Pesha'), total: t('Gjithsej'), reps: t('Përsëritjet'), seconds: t('Koha') };

const most = (session: Session, field: RecordKind) => Math.max(0, ...session.sets.map((s) => s[field] ?? 0));

const valueOf: Record<Line, (session: Session) => number | null> = {
  max: (s) => bestMax(s.sets),
  kg: (s) => most(s, 'kg'),
  total: (s) => kgOf(s),
  reps: (s) => most(s, 'reps'),
  seconds: (s) => most(s, 'seconds'),
};
const textOf = (line: Line, value: number) =>
  line === 'reps' ? t('{count} përsëritje', { count: value }) : line === 'seconds' ? `${value}\u00a0s` : line === 'total' ? kgText(value) : weightText(value);

/** Workouts shown until someone asks for more. */
const PIECE = 6;

function OneExercise({ history, workouts }: { history: ExerciseHistory; workouts: SavedWorkout[] }) {
  const { id, name, sessions } = history;
  const lines = (Object.keys(lineNames) as Line[]).filter((line) => (line === 'reps' ? !history.best.kg : true) && sessions.some((s) => (valueOf[line](s) ?? 0) > 0));
  const [chosen, setLine] = useState<Line | null>(null);
  const line = chosen ?? lines[0];
  const [shown, setShown] = useState(PIECE);
  const points = [...sessions].reverse().flatMap((s) => {
    const value = valueOf[line](s);
    return value ? [{ date: s.date, value }] : [];
  });
  const byId = new Map(workouts.map((w) => [w.id, w]));
  return (
    <>
      <header className="report__top">
        <BackTo page={pages.progress} />
        <ExerciseStill id={id} />
        <h1><ExerciseName id={id} name={name} /></h1>
      </header>
      <ul className="bests">
        {bestsOf(history).map((b) => <li key={b.kind}><small>{b.name}</small><b>{b.text}</b><span>{formatDate(b.date)}</span></li>)}
      </ul>
      <div className="report__parts">
        <div className="report__part">
          {lines.length > 1 && <Choice label={t('Çfarë tregon vija')} hideLabel options={lines.map((value) => ({ value, label: lineNames[value] }))} value={line} onChange={setLine} />}
          <LineChart key={line} label={lineNames[line]} points={points} text={(value) => textOf(line, value)} when={formatDate} />
          {line === 'max' && <p className="muted">{t('Sa mund të ngresh një herë, i llogaritur nga seritë e tua. Mos e provo pa ndihmë.')}</p>}
        </div>
        <div className="report__part">
          <PanelTitle title={t('Të gjitha herët')} note={String(sessions.length)} />
          <ul className="day-list sessions">
            {sessions.slice(0, shown).map((s) => {
              const workout = byId.get(s.workoutId)!;
              return (
                <li key={s.workoutId}>
                  <Link to={`/kalendari/${s.workoutId}`}>
                    <span>{formatDate(s.date)}{recordsIn(workout, workouts).some((r) => r.id === id) && <img src={medal} alt={t('Rekord i ri')} />}<small>{workoutName(s.workout)}</small></span>
                    <span className="sessions__sets">{s.sets.map((set, i) => <b key={i}>{setText(s.kind, set)}</b>)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {sessions.length > shown && <button type="button" className="button button--quiet" onClick={() => setShown(shown + 4 * PIECE)}>{t('Shfaq më shumë')}</button>}
        </div>
      </div>
    </>
  );
}

/* Muscles */

const periods = [{ value: 'now', label: t('Këtë javë') }, { value: 'last', label: t('Java e kaluar') }, { value: 'month', label: t('4 javë') }] as const satisfies readonly { value: Period; label: string }[];

/** Sets that give a muscle its full color in one week. */
const FULL_WEEK = 12;

const Bodies = ({ levels, sex }: { levels: ReturnType<typeof muscleLevels>; sex: Profile['sex'] | undefined }) => (
  <div className="body-pair report__bodies">
    <BodyMap sex={sex ?? 'f'} side="front" levels={levels} />
    <BodyMap sex={sex ?? 'f'} side="back" levels={levels} />
  </div>
);

export const MusclesPage = () => <Report title={t('Muskujt')}>{(workouts, profile) => <Muscles workouts={workouts} sex={profile?.sex} />}</Report>;

function Muscles({ workouts, sex }: { workouts: SavedWorkout[]; sex?: Profile['sex'] }) {
  const today = todayIso();
  // A week that has just begun says little, so the one before it comes first then.
  const [period, setPeriod] = useState<Period>(() => {
    const [now, last] = [periodOf(workouts, 'now', today).workouts.length, periodOf(workouts, 'last', today).workouts.length];
    return now && now >= last ? 'now' : last ? 'last' : 'month';
  });
  const { workouts: own, weeks } = periodOf(workouts, period, today);
  const worked = own.flatMap((w) => w.exercises).flatMap(workedSets);
  const balance = balanceOf(own, weeks);
  // For several weeks, the sets of one week on average.
  const each = worked.map((w) => ({ ...w, sets: w.sets / weeks }));
  const { push, pull, uneven } = balance;
  return (
    <>
      <Poster title={t('Muskujt')} image={legs} className="report__poster report__poster--muscles" size={[230, 330]} out={[10, -60]}>
        <p>{t('Sa seri bëri çdo muskul')}</p>
        <BackTo page={pages.progress} />
      </Poster>
      <div className="report__switch"><Choice label={t('Koha')} hideLabel options={periods} value={period} onChange={setPeriod} /></div>
      {!worked.length ? <div className="report__part"><p>{t('Asnjë stërvitje e ruajtur në këtë kohë.')}</p></div> : (
        <div className="report__parts report__parts--three">
          <div className="report__part"><Bodies levels={muscleLevels(each, FULL_WEEK)} sex={sex} /></div>
          <div className="report__part">
            <MuscleSets exercises={each} pointOut={false} note={period === 'month' ? t('mesatarisht në javë') : undefined} />
            <p className="muted">{t('Një seri numërohet e plotë për muskulin kryesor dhe gjysmë për ndihmësin.')}</p>
          </div>
          <div className="report__part">
            <PanelTitle title={t('Baraspesha')} note={period === 'month' ? t('mesatarisht në javë') : undefined} />
            <Beam left={[t('Shtytje'), push]} right={[t('Tërheqje'), pull]} />
            <Beam left={[t('Pjesa e sipërme'), balance.upper]} right={[t('Pjesa e poshtme'), balance.lower]} />
            {/* This week can still even out. */}
            {uneven && period !== 'now' && <p className="report__hint">{t('{push} seri shtytje, vetëm {pull} tërheqje', { push, pull })}. {t('Supet kërkojnë të dyja.')}</p>}
          </div>
        </div>
      )}
    </>
  );
}

/** Two amounts that share one bar. */
function Beam({ left, right }: { left: [name: string, sets: number]; right: [name: string, sets: number] }) {
  return (
    <div className="beam">
      <p><span><b>{left[1]}</b> {left[0]}</span><span>{right[0]} <b>{right[1]}</b></span></p>
      <div aria-hidden="true"><i style={{ flexGrow: left[1] }} /><i style={{ flexGrow: right[1] }} /></div>
    </div>
  );
}

/* One month */

export const MonthPage = () => <Report title={t('Muaji')}>{(workouts, profile) => <OneMonth workouts={workouts} sex={profile?.sex} />}</Report>;

const WEEKS_IN_MONTH = 4.35;

function OneMonth({ workouts, sex }: { workouts: SavedWorkout[]; sex?: Profile['sex'] }) {
  const [params, setParams] = useSearchParams();
  const now = `${todayIso().slice(0, 7)}-01`;
  const asked = `${params.get('muaji') ?? ''}-01`;
  const first = /^\d{4}-(0[1-9]|1[0-2])-01$/.test(asked) && asked < now ? asked : now;
  const oldest = `${(workouts.at(-1)?.performed_on ?? now).slice(0, 7)}-01`;
  const go = (month: string) => setParams(month === now ? {} : { muaji: month.slice(0, 7) }, { replace: true });
  const month = monthOf(workouts, first);
  const before = monthOf(workouts, addMonths(first, -1));
  const name = (iso: string) => monthNames[partsOf(iso).month];
  const records = recordsOf(month.workouts, workouts);
  const top = topExercises(month.workouts, 5);
  const worked = month.workouts.flatMap((w) => w.exercises).flatMap(workedSets);
  const tiles: { label: string; of: (m: Month) => number; text: (n: number) => string }[] = [
    { label: t('Ditë me stërvitje'), of: (m) => m.days, text: String },
    { label: t('Koha'), of: (m) => m.minutes, text: hoursText },
    { label: t('Seri'), of: (m) => m.sets, text: String },
    { label: t('Pesha e ngritur'), of: (m) => m.kg, text: kgText },
  ];
  return (
    <>
      <Poster title={`${name(first)} ${partsOf(first).year}`} image={calendar} hero={month.workouts.filter((w) => !isLight(w)).length} className="report__poster" size={[250, 480]} out={[118, 20]}>
        <p>{t('stërvitje në muaj')}</p>
        <div className="report__months">
          <BackTo page={pages.progress} />
          <button type="button" className="button button--quiet button--small" aria-label={t('Muaji i kaluar')} disabled={first <= oldest} onClick={() => go(addMonths(first, -1))}><Icon name="back" /></button>
          <button type="button" className="button button--quiet button--small" aria-label={t('Muaji tjetër')} disabled={first >= now} onClick={() => go(addMonths(first, 1))}><Icon name="next" /></button>
        </div>
      </Poster>
      {!month.workouts.length ? <div className="report__part"><p>{t('Asnjë stërvitje e shënuar në këtë muaj.')}</p></div> : (
        <>
          <ul className="bests bests--four">
            {tiles.filter(({ of }) => of(month) > 0).map(({ label, of, text }) => (
              <li key={label}><small>{label}</small><b>{text(of(month))}</b>{before.workouts.length > 0 && <span>{name(addMonths(first, -1))}: {text(of(before))}</span>}</li>
            ))}
          </ul>
          <div className="report__parts report__parts--three">
            <div className="report__part">
              <PanelTitle title={t('Rekorde të reja')} note={String(records.length)} />
              {records.length ? (
                <ul className="day-list exercise-rows">
                  {records.map((r) => (
                    <li key={r.id}><Link to={`/progresi/ushtrimi/${r.id}`}><img className="exercise-rows__medal" src={medal} alt="" /><span><ExerciseName id={r.id} name={r.name} /></span></Link><span className="exercise-rows__dose"><b>{recordText(r)}</b></span></li>
                  ))}
                </ul>
              ) : <p>{t('Asnjë rekord këtë muaj. Edhe stërvitja e rregullt është progres.')}</p>}
            </div>
            {top.length > 0 && (
              <div className="report__part">
                <PanelTitle title={t('Ushtrimet më të shpeshta')} />
                <TopList top={top} />
              </div>
            )}
            <div className="report__part">
              <PanelTitle title={t('Muskujt që punuan')} />
              <Bodies levels={muscleLevels(worked, FULL_WEEK * WEEKS_IN_MONTH)} sex={sex} />
              <Link className="button button--quiet" to="/progresi/muskujt">{t('Seri për muskul')}</Link>
            </div>
          </div>
        </>
      )}
    </>
  );
}

const hoursText = (minutes: number) => (minutes < 60 ? `${minutes}\u00a0min` : `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}\u00a0${t('orë')}`);

/** The exercises done most, each one a link to its history. */
export const TopList = ({ top }: { top: ReturnType<typeof topExercises> }) => (
  <ul className="day-list exercise-rows">
    {top.map((e) => (
      <li key={e.id}>
        <Link to={`/progresi/ushtrimi/${e.id}`}><ExerciseStill id={e.id} /><span><ExerciseName id={e.id} name={e.name} /></span></Link>
        <span className="exercise-rows__dose"><b>{t('{times} herë', { times: e.times })}</b><small>{t('{sets} seri', { sets: e.sets })}</small></span>
      </li>
    ))}
  </ul>
);
