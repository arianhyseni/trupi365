import { useState } from 'react';
import { Navigate } from 'react-router';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import track from '../assets/objects/track.webp';
import { Choice } from '../components/Choice';
import { ClassLink } from '../components/ClassLink';
import { LoadProblem } from '../components/LoadProblem';
import { More } from '../components/More';
import { Poster } from '../components/Poster';
import { RunStrip } from '../components/RunStrip';
import { StopSigns } from '../components/StopSigns';
import { pages } from '../data/pages';
import { t } from '../i18n';
import { formatDate, todayIso } from '../lib/date';
import { LAST_RUN, RUNS_A_WEEK, WALK_MINUTES, longestRun, placeOf, runMinutes, runPlan, clock, runText, runWeeks, stepOf, type RunPlan } from '../lib/runPlan';
import { formatNumber } from '../lib/text';
import { useSportColor } from '../lib/useSportColor';

/** The running program: the run of today, and the nine weeks. */
export function RunningPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  useSportColor(account?.profile?.sport);
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={t('Vrapimi')} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const plan = account.profile && runPlan(account.profile, account.health, { today: todayIso(), workouts: history.workouts });
  if (!plan) return <Navigate to="/java-ime" replace />;
  return <Weeks plan={plan} />;
}

const runs = Array.from({ length: RUNS_A_WEEK }, (_, i) => ({ value: i + 1, label: t('Vrapimi {run}', { run: i + 1 }) }));

function Weeks({ plan }: { plan: RunPlan }) {
  const [step, setStep] = useState(plan.next);
  const { week, run } = placeOf(step);
  return (
    <section className="running">
      <title>{t('Vrapimi, Trupi365')}</title>
      <Poster title={t('Nga zero në 30 minuta')} image={track} size={[230, 460]} out={[72, 0]} back={pages.week}>
        <p>{t('Për fillestarë: 9 javë, 3 vrapime në javë.')}</p>
      </Poster>
      <div className="week-part running__grid">
        <div className="running__run">
          <h2 aria-live="polite">{t('Java {week}, vrapimi {run}', { week, run })}</h2>
          <Choice label={t('Vrapimet e javës')} hideLabel options={runs} value={run} onChange={(next) => setStep(stepOf(week, next))} />
          <RunStrip step={step} />
          <p><b>{runText(step)}</b> {t('Para dhe pas vrapimit ec nga {minutes} minuta.', { minutes: WALK_MINUTES })}</p>
          <p className="muted">{t('Gjithsej {minutes} minuta', { minutes: formatNumber(runMinutes(step)) })}</p>
          <Start plan={plan} step={step} />
        </div>
        <div className="running__weeks">
          <h2>{t('9 javët')}</h2>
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
          </ol>
          <p className="muted">{t('Numri tregon sa vrapon më së gjati pa ndalur.')}</p>
        </div>
        <div className="running__help">
          <div className="folds folds--cards">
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

/** The button, or why there is none today. */
function Start({ plan: { status, last, next, opens }, step }: { plan: RunPlan; step: number }) {
  if (step > next) return <p className="running__wait">{t('Ky vrapim hapet kur të mbarosh ata para tij.')}</p>;
  if (status === 'easier') return <p className="running__wait"><b>{t('Tani trupi ka nevojë për pushim.')}</b> {t('Je në një javë më të lehtë, ose dy stërvitjet e fundit ishin të rënda. Ec lirshëm dhe vrapo më vonë.')}</p>;
  if (status === 'rest') return <p className="running__wait"><b>{t('Sot pusho nga vrapimi.')}</b> {t('Vrapimi tjetër hapet më {date}.', { date: formatDate(opens) })}</p>;
  return (
    <>
      {last === LAST_RUN && step === LAST_RUN && <p className="running__wait"><b>{t('E mbarove programin.')}</b> {t('Mund ta bësh përsëri çdo vrapim.')}</p>}
      <ClassLink to={`/vrapo?vrapimi=${step}`} label={step <= last ? t('Bëje përsëri') : t('Fillo vrapimin')} />
    </>
  );
}
