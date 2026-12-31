import { useMemo } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import type { Profile } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import { ClassPlayer, type Outside } from '../components/ClassPlayer';
import { LoadProblem } from '../components/LoadProblem';
import { RunStrip } from '../components/RunStrip';
import { RUN_PLAN } from '../data/activities';
import { sportLooks } from '../data/sportLooks';
import { todayIso } from '../lib/date';
import { LAST_RUN, askedRun, isRunDone, placeOf, runMinutes, runPlan, runPlanName, runTimeline } from '../lib/runPlan';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';

/** Leads one run of the program, from the first walk to the last. */
export function RunPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  const [params] = useSearchParams();
  useSportColor(account?.profile?.sport);
  useRoom('training');
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={runPlanName()} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const { profile, health } = account;
  const plan = profile && runPlan(profile, health, { today: todayIso(), workouts: history.workouts });
  const step = plan && askedRun(params.get('vrapimi'), plan);
  if (!profile || !step || plan.status !== 'ready') return <Navigate to="/vrapimi" replace />;
  return <Run key={step} step={step} profile={profile} />;
}

const partNames = { warmUp: t('Fillimi'), intervals: t('Vrapimi'), coolDown: t('Fundi') };

const outsideFor = (step: number): Outside => {
  const isDone: (done: Parameters<Outside['end']>[0]) => boolean = ({ intervals = 0 }) => isRunDone(step, intervals);
  return {
    words: { short: t('Vrapimi ishte shumë i shkurtër për ta ruajtur.'), stop: t('Mbaro vrapimin'), goOn: t('Vazhdo vrapimin'), sure: t('Ta mbarojmë vrapimin këtu?') },
    hint: t('Mbaje ekranin hapur. Tre tinguj të shkurtër para se të vraposh, një tingull kur fillon ecja.'),
    save: t('Ruaje vrapimin'),
    end: (done) => {
      if (!isDone(done)) return { title: t('Mjafton për sot'), text: t('Ruaje kohën që bëre. Këtë vrapim e provon përsëri herën tjetër.') };
      if (step === LAST_RUN) return { title: t('Bravo, vrapove 30 minuta!'), text: t('E mbarove programin. Vazhdo të vraposh deri në 3 herë në javë, me një ditë pushim mes vrapimeve.') };
      return { title: t('Bravo, e mbarove vrapimin'), text: t('Nesër pusho. Pastaj vjen java {week}, vrapimi {run}.', placeOf(step + 1)) };
    },
    extra: (done) => (isDone(done) ? { step } : {}),
    strip: (index) => <RunStrip step={step} now={index} />,
  };
};

function Run({ step, profile }: { step: number; profile: Profile }) {
  const segments = useMemo(() => runTimeline(step), [step]);
  const name = runPlanName();
  const minutes = runMinutes(step);
  return (
    <ClassPlayer
      outside={outsideFor(step)} name={name} segments={segments} groups={[]} partNames={partNames} sex={profile.sex} hue={sportLooks[profile.sport ?? 'fitness'].hue}
      log={[{ plan: { id: RUN_PLAN, name, kind: 'clock', optionalWeight: false, perSide: false, target: `${minutes}\u00a0min`, preset: { seconds: minutes * 60 }, rest: 0, sets: 1 }, parts: ['warmUp', 'intervals', 'coolDown'] }]}
    />
  );
}
