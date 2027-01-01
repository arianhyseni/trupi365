import { useMemo } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import type { Profile } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import { Before, TooSore } from '../components/Before';
import { ClassPlayer } from '../components/ClassPlayer';
import { LoadProblem } from '../components/LoadProblem';
import { moves } from '../data/hiitProgram';
import { extraClassNames } from '../data/plans';
import { sportLooks } from '../data/sportLooks';
import { cautionsFor } from '../lib/cautions';
import { todayIso } from '../lib/date';
import { buildHiitProgram, hiitTimeline, type HiitClass } from '../lib/hiit';
import { chosenHiit } from '../lib/restDay';
import { TRAVEL_CLASS } from '../lib/travel';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { hiitName, hiitPlans } from '../lib/week';
import { t } from '../i18n';

export function HiitPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  const [params] = useSearchParams();
  useSportColor(account?.profile?.sport);
  useRoom('training');
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={t('Orë HIIT')} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (account.profile && params.has('shtese')) {
    const training = { today: todayIso(), workouts: history.workouts };
    const lesson = chosenHiit(account.profile, account.health, training);
    return (
      <Before title={t('Orë HIIT')} health={account.health} cautions={lesson ? cautionsFor('hiit', account.profile, account.health, training) : []}>
        {lesson ? <Class lesson={lesson} sex={account.profile.sex} name={t(extraClassNames.hiit)} /> : <TooSore title={t('Orë HIIT')} />}
      </Before>
    );
  }
  if (account.profile?.sport !== 'hiit') return <Navigate to="/java-ime" replace />;
  const profile = params.get('minuta') === String(TRAVEL_CLASS) ? { ...account.profile, minutes: TRAVEL_CLASS } as const : account.profile;
  const program = buildHiitProgram(profile, account.health, { today: todayIso(), workouts: history.workouts });
  // My week says why there is no program.
  if (program.status !== 'ready') return <Navigate to="/java-ime" replace />;
  return <Class lesson={(params.get('lloji') === 'plus' && program.jumps) || program.class} sex={account.profile.sex} />;
}

const partNames = { warmUp: t('Ngrohje'), intervals: t('Intervale'), floor: t('Ushtrime në dysheme'), coolDown: t('Qetësim dhe zgjatje') };

function Class({ lesson, sex, name }: { lesson: HiitClass; sex: Profile['sex']; /** For a class on a rest day. */ name?: string }) {
  // The lesson does not change while the page is open.
  const segments = useMemo(() => hiitTimeline(lesson), [lesson.jumps]);
  const [intervals, floor] = hiitPlans(lesson);
  return (
    <ClassPlayer
      name={name ?? hiitName(lesson)} segments={segments} partNames={partNames} sex={sex} hue={sportLooks.hiit.hue}
      groups={lesson.rounds.map((round) => round.map((id) => ({ id, name: moves[id].name })))}
      log={[{ plan: intervals, parts: ['warmUp', 'intervals'] }, ...(floor ? [{ plan: floor, parts: ['floor' as const] }] : [])]}
    />
  );
}
