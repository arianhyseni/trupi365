import { useMemo } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import type { Profile } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import { ClassPlayer } from '../components/ClassPlayer';
import { FormError, FormPage } from '../components/FormParts';
import { FASTER_WALK } from '../data/activities';
import { sportLooks } from '../data/sportLooks';
import { todayIso } from '../lib/date';
import { fasterWalk, fasterWalkName, walkMinutes, walkTimeline } from '../lib/fasterWalk';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';

/** Leads a walk with faster minutes, from the slow start to the slow finish. */
export function WalkPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  const [params] = useSearchParams();
  useSportColor(account?.profile?.sport);
  useRoom('training');
  const problem = error ?? history.error;
  if (problem) return <FormPage title={fasterWalkName()}><FormError message={problem} /></FormPage>;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const minutes = walkMinutes(params.get('minuta'));
  const { profile, health } = account;
  if (!profile || minutes === null || fasterWalk(profile, health, { today: todayIso(), workouts: history.workouts }) !== 'yes') return <Navigate to="/java-ime" replace />;
  return <Walk key={minutes} minutes={minutes} profile={profile} />;
}

const partNames = { warmUp: t('Fillimi'), intervals: t('1 minutë shpejt, 3 lehtë'), coolDown: t('Fundi') };

function Walk({ minutes, profile }: { minutes: number; profile: Profile }) {
  const segments = useMemo(() => walkTimeline(minutes), [minutes]);
  const name = fasterWalkName();
  return (
    <ClassPlayer
      walk name={name} segments={segments} groups={[]} partNames={partNames} sex={profile.sex} hue={sportLooks[profile.sport ?? 'fitness'].hue}
      log={[{ plan: { id: FASTER_WALK, name, kind: 'clock', optionalWeight: false, perSide: false, target: `${minutes}\u00a0min`, preset: { seconds: minutes * 60 }, rest: 0, sets: 1 }, parts: ['warmUp', 'intervals', 'coolDown'] }]}
    />
  );
}
