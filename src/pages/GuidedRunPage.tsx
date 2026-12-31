import { useMemo } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import type { Profile } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import { ClassPlayer, type Outside } from '../components/ClassPlayer';
import { LoadProblem } from '../components/LoadProblem';
import { RUN_5K } from '../data/activities';
import { sportLooks } from '../data/sportLooks';
import { todayIso } from '../lib/date';
import { isEnough, minutesOfRun, runDays, runName, runNumber, runState, runTimeline, type RunDay } from '../lib/run5k';
import { useRoom } from '../lib/useRoom';
import { t } from '../i18n';

/** Leads one run of the program to 5 km with a clock. */
export function GuidedRunPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  const [params] = useSearchParams();
  useRoom('training');
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={runName()} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const { profile, health } = account;
  const state = profile && runState(profile, health, { today: todayIso(), workouts: history.workouts });
  const index = state && !state.wait ? runNumber(params.get('numri'), state) : null;
  if (!profile || index === null) return <Navigate to="/vrapimi" replace />;
  return <Run key={index} index={index} profile={profile} />;
}

const partNames = { warmUp: t('Fillimi'), intervals: t('Vrapimi'), coolDown: t('Fundi') };
const words: Outside['words'] = {
  done: t('Bravo, e mbarove vrapimin'), short: t('Vrapimi ishte shumë i shkurtër për ta ruajtur.'), stop: t('Mbaro vrapimin'), goOn: t('Vazhdo vrapimin'), sure: t('Ta mbarojmë vrapimin këtu?'), save: t('Ruaje vrapimin'),
  sounds: t('Mbaje ekranin hapur. Tre tinguj të shkurtër para vrapimit, një tingull kur fillon ecja.'),
};

function Run({ index, profile }: { index: number; profile: Profile }) {
  const planned = runDays[index] as RunDay;
  const segments = useMemo(() => runTimeline(planned), [planned]);
  const outside = useMemo((): Outside => ({
    words, after: '/vrapimi',
    next: (seconds) => (isEnough(index, seconds) ? t('Pusho të paktën një ditë para vrapimit tjetër.') : t('E ndale herët, prandaj ky vrapim vjen përsëri herën tjetër.')),
  }), [index]);
  const name = runName();
  const minutes = minutesOfRun(planned);
  return (
    <ClassPlayer
      outside={outside} name={name} segments={segments} groups={[]} partNames={partNames} sex={profile.sex} hue={sportLooks[profile.sport ?? 'fitness'].hue}
      log={[{ plan: { id: RUN_5K, name, kind: 'clock', optionalWeight: false, perSide: false, target: `${minutes}\u00a0min`, preset: { seconds: minutes * 60 }, rest: 0, sets: 1 }, parts: ['warmUp', 'intervals', 'coolDown'], run: index }]}
    />
  );
}
