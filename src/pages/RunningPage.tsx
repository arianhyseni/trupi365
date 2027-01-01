import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import type { Profile, SavedHealth } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { saveWorkout, useWorkouts, workoutsChanged } from '../account/workouts';
import medal from '../assets/objects/medal.webp';
import track from '../assets/objects/track.webp';
import { AskFirst, CautionList, sure } from '../components/Before';
import { Choice } from '../components/Choice';
import { ClassLink } from '../components/ClassLink';
import { FormError } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { More } from '../components/More';
import { Poster } from '../components/Poster';
import { RunStrip } from '../components/RunStrip';
import { Sheet } from '../components/Sheet';
import { StopSigns } from '../components/StopSigns';
import { Tape } from '../components/Tape';
import { RUN_PLAN } from '../data/activities';
import { pages } from '../data/pages';
import { nameToSave } from '../data/plans';
import { toast } from '../lib/toast';
import { t } from '../i18n';
import { cautionsFor, mustAsk, runLevel } from '../lib/cautions';
import { formatDate, todayIso } from '../lib/date';
import type { Training } from '../lib/progress';
import { nextRunDay, runLimits, runLoad } from '../lib/runLoad';
import { GOAL_METERS, GOAL_STEP, RUNS_A_WEEK, WALK_MINUTES, clock, goalSeconds, longestRun, placeOf, runMinutes, runPlan, runPlanName, runText, runWeeks, stepOf, type RunPlan } from '../lib/runPlan';
import type { TapeScale } from '../lib/tape';
import { formatNumber } from '../lib/text';
import { useSportColor } from '../lib/useSportColor';

/** The minutes a beginner may need for 5 km. */
const GOAL_TIME: TapeScale = { step: 1, min: 15, max: 120, long: 5, start: 38 };

/** The running program: the run of today, the nine weeks, and 5 km at the end. */
export function RunningPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  useSportColor(account?.profile?.sport);
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={t('Vrapimi')} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (!account.profile) return <Navigate to="/java-ime" replace />;
  const plan = runPlan(history.workouts);
  return <Weeks key={plan.last} plan={plan} seconds={goalSeconds(history.workouts)} runner={{ profile: account.profile, health: account.health, training: { today: todayIso(), workouts: history.workouts } }} />;
}

const runs = Array.from({ length: RUNS_A_WEEK }, (_, i) => ({ value: i + 1, label: t('Vrapimi {run}', { run: i + 1 }) }));

interface Runner { profile: Profile; health: SavedHealth | null; training: Training }

function Weeks({ plan, seconds, runner }: { plan: RunPlan; runner: Runner; /** Of the newest 5 km. */ seconds?: number }) {
  const [step, setStep] = useState(plan.next);
  const { week, run } = placeOf(step);
  const goal = step === GOAL_STEP;
  return (
    <section className="running">
      <title>{t('Vrapimi, Trupi365')}</title>
      <Poster title={t('Nga zero në 5 km')} image={track} size={[180, 400]} out={[8, 0]} back={pages.week}>
        <p>{t('9 javë, 3 vrapime në javë. Në fund, 5 km.')}</p>
      </Poster>
      <div className="week-part running__grid">
        <div className="running__run">
          <h2 aria-live="polite">{goal ? t('Vrapo 5 km') : t('Java {week}, vrapimi {run}', { week, run })}</h2>
          {goal ? (
            <ol className="running__steps">
              <li>{t('Zgjidh një rrugë të sheshtë 5 km, të matur në hartë, ose shiritin e vrapimit.')}</li>
              <li>{t('Ec {minutes} minuta, pastaj vrapo ngadalë.', { minutes: WALK_MINUTES })}</li>
              <li>{t('Ec sa herë të duash. Koha nuk ka rëndësi.')}</li>
            </ol>
          ) : (
            <>
              <Choice label={t('Vrapimet e javës')} hideLabel options={runs} value={run} onChange={(next) => setStep(stepOf(week, next))} />
              <RunStrip step={step} />
              <p><b>{runText(step)}</b> {t('Para dhe pas vrapimit ec nga {minutes} minuta.', { minutes: WALK_MINUTES })}</p>
              <p className="muted">{t('Gjithsej {minutes} minuta', { minutes: formatNumber(runMinutes(step)) })}</p>
            </>
          )}
          {goal && plan.last === GOAL_STEP && seconds !== undefined && <p className="running__wait"><b>{t('E mbarove programin: 5 km në {minutes} minuta. Bravo!', { minutes: Math.round(seconds / 60) })}</b> {t('Mund ta bësh përsëri çdo vrapim.')}</p>}
          <Start plan={plan} step={step} runner={runner} />
        </div>
        <div className="running__weeks">
          <h2>{t('9 javët')}</h2>
          <p className="muted">{t('Numri tregon sa vrapon më së gjati pa ndalur.')}</p>
          <ol>
            {runWeeks.map((_, i) => {
              const number = i + 1;
              const done = Math.max(0, Math.min(RUNS_A_WEEK, plan.last - i * RUNS_A_WEEK));
              return (
                <li key={number}>
                  <button type="button" aria-pressed={number === week} data-done={done === RUNS_A_WEEK} onClick={() => setStep(number === placeOf(plan.next).week ? plan.next : stepOf(number, 1))}>
                    <small>{t('Java {week}', { week: number })}</small>
                    <b>{clock(longestRun(number))}<span>{'\u00a0'}min</span></b>
                    <span className="running__dots" role="img" aria-label={t('{done} nga {all} vrapime', { done, all: RUNS_A_WEEK })}>{runs.map(({ value }) => <i key={value} data-on={value <= done} />)}</span>
                  </button>
                </li>
              );
            })}
            <li className="running__goal">
              <button type="button" aria-pressed={goal} onClick={() => setStep(GOAL_STEP)}>
                <small>{t('Në fund')}</small>
                <b>5{'\u00a0'}km</b>
                <span className="running__dots" role="img" aria-label={plan.last === GOAL_STEP ? t('E bërë') : t('Ende jo')}><i data-on={plan.last === GOAL_STEP} /></span>
              </button>
            </li>
          </ol>
        </div>
        <div className="running__help">
          <OwnRuns {...runner} />
          <div className="folds folds--cards">
            <More title={t('Vrapon tashmë?')}><p>{t('Nis nga java që të përshtatet. Çdo vrapim është i hapur, edhe 5 km në fund.')}</p></More>
            <More title={t('Sa shpejt të vrapoj?')}><p>{t('Ngadalë. Duhet të mund të flasësh gjatë vrapimit. Nëse nuk mundesh, ngadalëso.')}</p></More>
            <More title={t('Java ishte e rëndë?')}><p>{t('Bëje përsëri. Zgjidh një javë që e ke bërë dhe vazhdo prej saj. Askush nuk e mat kohën.')}</p></More>
            <More title={t('Në cilat ditë?')}><p>{t('Lëre një ditë pushim mes vrapimeve. Më mirë vrapo në ditë pa stërvitje për këmbët.')}</p></More>
            <More title={t('Çfarë më duhet?')}><p>{t('Atlete vrapimi që të rrinë mirë, dhe një rrugë e sheshtë ose shirit vrapimi.')}</p></More>
          </div>
          <p className="muted">{t('Nëse të fillon dhimbje te gjunjët, kyçet e këmbëve ose kërcinjtë, ndalo vrapimin dhe ec.')}</p>
          <StopSigns />
        </div>
      </div>
    </section>
  );
}

/** The button, and before it what speaks against running today. */
function Start({ plan: { last, next }, step, runner: { profile, health, training } }: { plan: RunPlan; step: number; runner: Runner }) {
  const [marking, setMarking] = useState(false);
  const reason = mustAsk(health);
  if (reason) return <AskFirst reason={reason} />;
  const level = runLevel(profile, health, training);
  const cautions = cautionsFor('run', profile, health, training);
  const opens = nextRunDay(training, level);
  const skipped = step > next && level === 'beginner';
  const warnings = (cautions.length > 0 || skipped) && (
    <>
      {cautions.length > 0 && <CautionList cautions={cautions} />}
      {opens > training.today && <p>{t('Më mirë prit deri më {date}.', { date: formatDate(opens) })}</p>}
      {skipped && <p>{t('Ky vrapim vjen pas disa të tjerëve. Nëse është i rëndë, kthehu te java {week}.', placeOf(next))}</p>}
    </>
  );
  if (step < GOAL_STEP) return <>{warnings}<ClassLink to={`/vrapo?vrapimi=${step}`} state={sure} label={cautions.length ? t('Vrapo gjithsesi') : step <= last ? t('Bëje përsëri') : t('Fillo vrapimin')} /></>;
  return (
    <>
      {warnings}
      <div className="start"><button type="button" className="button button--accent button--big" onClick={() => setMarking(true)}>{t('I vrapova 5 km')}</button></div>
      {marking && <SaveGoal onClose={() => setMarking(false)} />}
    </>
  );
}

/** How much the member has run lately, with the program and without it, and the way to write down another run. */
function OwnRuns({ profile, health, training }: Runner) {
  const { today, week } = runLoad(training.workouts, training.today);
  return (
    <div className="running__own">
      <div>
        <h2>{t('Vrapimet e tua')}</h2>
        <p>{t('{runs} ditë me vrapim në 7 ditët e fundit. Për nivelin tënd, deri në {most} mjaftojnë.', { runs: week + Number(today), most: runLimits[runLevel(profile, health, training)].week })}</p>
      </div>
      <Link className="button button--quiet" to="/kalendari/aktivitet?lloji=activity-run">{t('Shëno një vrapim tjetër')}</Link>
    </div>
  );
}

/** Asks for the minutes of the 5 km and saves them. */
function SaveGoal({ onClose }: { onClose: () => void }) {
  const [id] = useState(() => crypto.randomUUID());
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState(false);
  const typed = /^\d{1,3}$/.test(text.trim()) ? Number(text) : 0;
  const minutes = typed >= GOAL_TIME.min && typed <= GOAL_TIME.max ? typed : null;
  const save = useSubmit(async () => {
    if (minutes === null) return;
    const name = runPlanName();
    await saveWorkout({ id, name: nameToSave(name), performed_on: todayIso(), minutes, exercises: [{ id: RUN_PLAN, name, kind: 'clock', perSide: false, step: GOAL_STEP, sets: [{ seconds: minutes * 60, meters: GOAL_METERS }] }] });
    onClose();
    // The page stays open, so it has to read the workouts again.
    workoutsChanged();
    toast({ look: 'win', image: medal, title: t('Bravo, 5 km!'), text: t('{minutes} minuta', { minutes }) });
    window.scrollTo(0, 0);
  });
  return (
    <Sheet title={t('Sa minuta të deshën?')} keepOpen onClose={onClose}>
      <div className="running__sheet">
        <div className="weigh"><Tape scale={GOAL_TIME} text={text} value={minutes} unit={t('min')} label={t('Minuta')} format={String} inputMode="numeric" wrong={wrong} onChange={(next) => { setText(next); setWrong(false); }} /></div>
        <button type="button" className="button button--accent button--big" disabled={save.busy} onClick={() => { setWrong(minutes === null); if (minutes !== null) save.submit(); }}>{save.busy ? t('Po ruhet…') : t('Ruaj')}</button>
        <FormError message={wrong ? t('Rrëshqit te minutat e tua.') : save.error} />
      </div>
    </Sheet>
  );
}
