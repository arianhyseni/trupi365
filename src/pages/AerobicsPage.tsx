import { useMemo } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import type { Profile } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import { Before } from '../components/Before';
import { ClassPlayer } from '../components/ClassPlayer';
import { LoadProblem } from '../components/LoadProblem';
import { steps } from '../data/aerobicsProgram';
import { extraClassNames } from '../data/plans';
import { sportLooks } from '../data/sportLooks';
import { buildAerobicsProgram, timeline, type AerobicsClass } from '../lib/aerobics';
import { todayIso } from '../lib/date';
import { extraAerobics } from '../lib/restDay';
import { TRAVEL_CLASS } from '../lib/travel';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { className, classPlans } from '../lib/week';
import { t } from '../i18n';

export function AerobicsPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  const [params] = useSearchParams();
  useSportColor(account?.profile?.sport);
  useRoom('training');
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={t('Orë aerobie')} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (account.profile && params.has('shtese')) {
    const lesson = extraAerobics(account.profile, account.health, { today: todayIso(), workouts: history.workouts });
    return <Before title={t('Orë aerobie')} health={account.health} cautions={[]}>{lesson && <Class lesson={lesson} sex={account.profile.sex} name={t(extraClassNames.aerobics)} />}</Before>;
  }
  if (account.profile?.sport !== 'aerobics') return <Navigate to="/java-ime" replace />;
  const profile = params.get('minuta') === String(TRAVEL_CLASS) ? { ...account.profile, minutes: TRAVEL_CLASS } as const : account.profile;
  const program = buildAerobicsProgram(profile, account.health, { today: todayIso(), workouts: history.workouts });
  // My week says why there is no program.
  if (program.status !== 'ready') return <Navigate to="/java-ime" replace />;
  return <Class lesson={(params.get('lloji') === 'hi-lo' && program.hiLo) || program.class} sex={account.profile.sex} />;
}

const partNames = { warmUp: t('Ngrohje'), aerobics: t('Aerobi'), floor: t('Pilates dhe forcë'), coolDown: t('Qetësim dhe zgjatje') };

function Class({ lesson, sex, name }: { lesson: AerobicsClass; sex: Profile['sex']; /** For a class on a rest day. */ name?: string }) {
  // The lesson does not change while the page is open.
  const segments = useMemo(() => timeline(lesson), [lesson.hiLo]);
  const [aerobics, floor] = classPlans(lesson);
  return (
    <ClassPlayer
      name={name ?? className(lesson)} segments={segments} partNames={partNames} sex={sex} hue={sportLooks.aerobics.hue}
      groups={lesson.combinations.map((combination) => combination.map((id) => ({ id, name: steps[id].name })))}
      log={[{ plan: aerobics, parts: ['warmUp', 'aerobics'] }, ...(floor ? [{ plan: floor, parts: ['floor' as const] }] : [])]}
    />
  );
}
