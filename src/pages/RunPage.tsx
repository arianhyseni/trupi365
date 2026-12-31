import { useState, type CSSProperties } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { saveWorkout, useWorkouts, workoutsChanged } from '../account/workouts';
import track from '../assets/objects/track.webp';
import { ClassLink } from '../components/ClassLink';
import { FormError } from '../components/FormParts';
import { Icon } from '../components/Icon';
import { LoadProblem } from '../components/LoadProblem';
import { More } from '../components/More';
import { Poster } from '../components/Poster';
import { Rich } from '../components/Rich';
import { Sheet } from '../components/Sheet';
import { StopSigns } from '../components/StopSigns';
import { Tape } from '../components/Tape';
import { RUN_5K } from '../data/activities';
import { pages } from '../data/pages';
import { nameToSave, weekdays } from '../data/plans';
import { t } from '../i18n';
import { todayIso, weekdayOf } from '../lib/date';
import { EASY_WEEKS } from '../lib/progress';
import { GOAL_METERS, RUNS_A_WEEK, WALK_MINUTES, goalSeconds, minutesOfRun, runDays, runName, runState, runTimeline, runWeeks, weekBefore, type RunDay, type RunState } from '../lib/run5k';
import type { TapeScale } from '../lib/tape';

const GOAL_TIME: TapeScale = { step: 1, min: 15, max: 120, long: 5, start: 38 };

const whatToDo = ({ times, run, walk }: RunDay) => (times === 1
  ? t('Vrapo {run} minuta pa ndalur', { run })
  : run === 1 ? t('{times} herë: vrapo 1 minutë, ec {walk}', { times, walk }) : t('{times} herë: vrapo {run} minuta, ec {walk}', { times, run, walk }));

/** The program from walking to 5 km in eight weeks: what comes now, and the way until the end. */
export function RunPage() {
  const { account, error } = useAccount({ remembered: true });
  const history = useWorkouts({ remembered: true });
  const location = useLocation() as { state: { saved?: string } | null };
  const problem = error ?? history.error;
  const title = pages.run.name;
  if (problem) return <LoadProblem title={title} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const { profile, health } = account;
  const training = { today: todayIso(), workouts: history.workouts };
  const state = profile && runState(profile, health, training);
  // My week does not offer it to members who should not run.
  if (!state) return <Navigate to="/java-ime" replace />;
  const seconds = state.finished ? goalSeconds(training) : undefined;
  const saved = location.state?.saved;
  return (
    <section className="run">
      <title>{`${title}, Trupi365`}</title>
      <p role="status" className={saved ? 'history__saved' : 'visually-hidden'}>{saved && <Rich text="<b>U ruajt:</b> {saved}" values={{ saved }} />}</p>
      <Poster title={title} image={track} size={[205, 480]} out={[6, 20]} className="run__poster" back={pages.week} hero={state.finished ? undefined : `${state.behind}/${runDays.length}`}>
        <p>{state.finished ? t('E mbarove programin. Bravo!') : t('vrapime të bëra')}</p>
      </Poster>
      <div className="week-part run__grid">
        <div className="run__now">
          {state.finished && seconds !== undefined && <p className="run__goal"><b>5 km</b> {t('në {minutes} minuta', { minutes: Math.round(seconds / 60) })}</p>}
          <Now key={state.next} state={state} />
        </div>
        <div className="run__way">
          <h2>{t('Rruga deri te 5 km')}</h2>
          <Way behind={state.behind} next={state.finished ? null : state.next} />
          <div className="folds folds--cards">
            <More title={t('Sa shpejt të vrapoj?')}><p>{t('Ngadalë. Duhet të mund të flasësh gjatë vrapimit. Ec sa herë të duash dhe mos u nxito për kohën.')}</p></More>
            <More title={t('Në cilat ditë?')}><p>{t('Tri herë në javë, me të paktën një ditë pushim mes tyre. Më mirë në ditët pa stërvitje. Nëse bien në të njëjtën ditë, vrapo pas stërvitjes.')}</p></More>
            <Hard state={state} />
          </div>
          <StopSigns />
        </div>
      </div>
    </section>
  );
}

/** Every week as a bar with its longest run, and a dot for each of its runs. */
function Way({ behind, next }: { behind: number; next: number | null }) {
  const longest = runWeeks.map((week) => Math.max(...week.map((d) => (d === '5km' ? 0 : d.run))));
  const top = Math.max(...longest) + 8;
  return (
    <>
      <p className="muted">{t('Minutat më të gjata pa ndalur, çdo javë.')}</p>
      <ol className="run__weeks">
        {runWeeks.map((week, i) => {
          const goal = week.includes('5km');
          const done = Math.min(RUNS_A_WEEK, Math.max(0, behind - i * RUNS_A_WEEK));
          return (
            <li key={i} style={{ '--tall': goal ? 1 : longest[i] / top } as CSSProperties} data-goal={goal} data-done={done === RUNS_A_WEEK} aria-current={next !== null && Math.floor(next / RUNS_A_WEEK) === i ? 'step' : undefined}>
              <span className="visually-hidden">{t('Java {number}: {done} nga {runs} vrapime.', { number: i + 1, done, runs: RUNS_A_WEEK })} </span>
              <b>{goal ? '5 km' : longest[i]}</b>
              <i />
              <small aria-hidden="true">{i + 1}</small>
              <span className="run__dots" aria-hidden="true">{week.map((_, n) => <em key={n} data-on={n < done} />)}</span>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function Now({ state }: { state: RunState }) {
  const { next, wait, back, finished } = state;
  const [marking, setMarking] = useState(false);
  const planned = runDays[next];
  const place = t('Java {week}, vrapimi {number} nga {runs}', { week: Math.floor(next / RUNS_A_WEEK) + 1, number: (next % RUNS_A_WEEK) + 1, runs: RUNS_A_WEEK });
  return (
    <>
      <div className="run__card">
        <small>{finished ? t('Do ta nisësh përsëri?') : place}</small>
        <h2>{planned === '5km' ? t('Vrapo 5 km') : whatToDo(planned)}</h2>
        {planned === '5km' ? (
          <ol className="run__steps">
            <li>{t('Zgjidh një rrugë të sheshtë 5 km, të matur në hartë, ose shiritin e vrapimit.')}</li>
            <li>{t('Ec {minutes} minuta, pastaj vrapo ngadalë.', { minutes: WALK_MINUTES })}</li>
            <li>{t('Ec sa herë të duash. Koha nuk ka rëndësi.')}</li>
          </ol>
        ) : (
          <>
            <div className="walk-minutes" aria-hidden="true">
              {runTimeline(planned).map(({ part, pace, seconds }, i) => <i key={i} data-pace={pace ?? part} style={{ '--long': seconds } as CSSProperties} />)}
            </div>
            <p>{t('{minutes} minuta gjithsej, me {walk} minuta ecje në fillim dhe në fund.', { minutes: minutesOfRun(planned), walk: WALK_MINUTES })}</p>
          </>
        )}
        {back && <p className="run__back"><Icon name="back" />{back === 'start' ? t('Kaluan 4 javë pa vrapuar, prandaj nis nga java 1.') : t('Kaluan 2 javë pa vrapuar, prandaj kthehesh një javë prapa.')}</p>}
        {wait ? <p className="run__wait"><Icon name={wait.why === 'easyWeeks' ? 'lock' : 'moon'} /><span>{waitText(wait)}</span></p> : (
          <>
            {planned === '5km'
              ? <div className="start"><button type="button" className="button button--accent button--big" onClick={() => setMarking(true)}>{t('I vrapova 5 km')}</button></div>
              : <ClassLink to={`/vrapo?numri=${next + 1}`} label={t('Fillo vrapimin')} />}
            {planned !== '5km' && <button type="button" className="button button--quiet run__mark" onClick={() => setMarking(true)}>{t('E bëra pa telefon')}</button>}
          </>
        )}
      </div>
      {marking && <MarkRun index={next} onClose={() => setMarking(false)} />}
    </>
  );
}

function waitText(wait: NonNullable<RunState['wait']>): string {
  if (wait.why === 'easyWeeks') return t('Vrapimi hapet pas javëve të lehta. Tani je në javën {week} nga {weeks}.', { week: wait.week, weeks: EASY_WEEKS });
  if (wait.why === 'tired') return t('Dy stërvitjet e fundit ishin të rënda. Sot pusho nga vrapimi.');
  if (wait.why === 'easierWeek') return t('Kjo është javë më e lehtë në programin tënd. Vrapimi vazhdon javën tjetër.');
  return t('Tani pusho. Vrapimi tjetër: {day}.', { day: weekdays[weekdayOf(wait.opens)].toLowerCase() });
}

/** Repeating the week before is always allowed on a day for running. */
function Hard({ state: { next, wait, finished } }: { state: RunState }) {
  const before = finished ? null : weekBefore(next);
  return (
    <More title={t('Java ishte e rëndë?')}>
      <p>{before === null ? t('Ec më shumë dhe vrapo më ngadalë. Nga java 2 mund ta përsëritësh javën e kaluar.') : t('Përsërite. Programi vazhdon nga aty, dhe 5 km vijnë një javë më vonë.')}</p>
      {before !== null && !wait && <ClassLink to={`/vrapo?numri=${before + 1}`} label={t('Përsërit javën {week}', { week: before / RUNS_A_WEEK + 1 })} />}
    </More>
  );
}

/** Writes down a run that was done without the clock, or the time of the 5 km. */
function MarkRun({ index, onClose }: { index: number; onClose: () => void }) {
  const navigate = useNavigate();
  const [id] = useState(() => crypto.randomUUID());
  const planned = runDays[index];
  const goal = planned === '5km';
  const [text, setText] = useState(goal ? '' : String(minutesOfRun(planned)));
  const [wrong, setWrong] = useState(false);
  const typed = /^\d{1,3}$/.test(text.trim()) ? Number(text) : 0;
  const minutes = typed >= GOAL_TIME.min && typed <= GOAL_TIME.max ? typed : null;
  const save = useSubmit(async () => {
    if (minutes === null) return;
    const name = runName();
    const set = { seconds: minutes * 60, ...(goal && { meters: GOAL_METERS }) };
    await saveWorkout({ id, name: nameToSave(name), performed_on: todayIso(), minutes, exercises: [{ id: RUN_5K, name, kind: 'clock', perSide: false, sets: [set], run: index }] });
    onClose();
    // The page stays open, so it has to read the workouts again.
    workoutsChanged();
    navigate('/vrapimi', { replace: true, state: { saved: name } });
    window.scrollTo(0, 0);
  });
  return (
    <Sheet title={goal ? t('Sa minuta të deshën?') : t('Ta shënojmë si të bërë?')} keepOpen={goal} onClose={onClose}>
      <div className="run__sheet">
        {goal
          ? <div className="weigh"><Tape scale={GOAL_TIME} text={text} value={minutes} unit={t('min')} label={t('Minuta')} format={String} inputMode="numeric" wrong={wrong} onChange={(next) => { setText(next); setWrong(false); }} /></div>
          : <p>{whatToDo(planned)}. {t('{minutes} minuta gjithsej, me {walk} minuta ecje në fillim dhe në fund.', { minutes: minutesOfRun(planned), walk: WALK_MINUTES })}</p>}
        <button type="button" className="button button--accent button--big" disabled={save.busy} onClick={() => { setWrong(minutes === null); if (minutes !== null) save.submit(); }}>{save.busy ? t('Po ruhet…') : goal ? t('Ruaj') : t('Po, e bëra')}</button>
        <FormError message={wrong ? t('Rrëshqit te minutat e tua.') : save.error} />
      </div>
    </Sheet>
  );
}
