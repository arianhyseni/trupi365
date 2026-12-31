import { useMemo } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import type { Profile, SavedHealth } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import { GuidePlayer } from '../components/GuidePlayer';
import { sportLooks } from '../data/sportLooks';
import { stretchCount } from '../data/warmUpCoolDown';
import { coolDownFor, coolDownTimeline, dayOf } from '../lib/guide';
import { stageOf } from '../lib/program';
import type { SavedWorkout } from '../lib/training';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { mayTrain } from '../lib/week';
import { t } from '../i18n';

/** The stretches after a workout. The workout is already saved, so leaving costs nothing. */
export function StretchPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { account, error } = useAccount();
  const history = useWorkouts();
  useSportColor(account?.profile?.sport);
  useRoom('training');
  const summary = `/kalendari/${id}/permbledhja`;
  if (error || history.error) return <Navigate to={summary} replace />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const workout = history.workouts.find((w) => w.id === id);
  const minutes = Number(params.get('minuta'));
  const { profile, health } = account;
  if (!workout || !profile || !mayTrain(health) || !(minutes in stretchCount)) return <Navigate to={summary} state={{ saved: true }} replace />;
  return <Stretches {...{ workout, minutes, profile, health, summary }} />;
}

function Stretches({ workout, minutes, profile, health, summary }: { workout: SavedWorkout; minutes: number; profile: Profile; health: SavedHealth | null; summary: string }) {
  const navigate = useNavigate();
  const segments = useMemo(() => {
    const stage = stageOf(profile, health, { today: workout.performed_on, workouts: [] });
    return coolDownTimeline(coolDownFor(minutes, stage.senior), dayOf(workout.exercises), stage);
    // They stay the same while the page is open.
  }, [workout.id, minutes]);
  return (
    <GuidePlayer
      name={t('Qetësim dhe zgjatje')} about={t('Stërvitja u ruajt. Tani qetësohu dhe zgjati muskujt që punuan. Zgjatu derisa të ndiesh një tërheqje të lehtë, pa dhimbje, dhe mos e mbaj frymën.')}
      segments={segments} sex={profile.sex} hue={sportLooks[profile.sport ?? 'fitness'].hue} skipLabel={t('Kaloje zgjatjen')}
      onEnd={() => navigate(summary, { replace: true, state: { saved: true } })}
    />
  );
}
