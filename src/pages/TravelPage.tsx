import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import { ClassLink } from '../components/ClassLink';
import { Choice } from '../components/Choice';
import { FormPage } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { StartButton } from '../components/StartButton';
import { StopSigns } from '../components/StopSigns';
import { DayRows } from '../components/WeekView';
import { buildAerobicsProgram } from '../lib/aerobics';
import { todayIso } from '../lib/date';
import { travelEffort } from '../lib/effort';
import { buildHiitProgram } from '../lib/hiit';
import { stageOf } from '../lib/program';
import { TRAVEL_CLASS, mayDoHiit, travelMinutes, travelWorkout, type TravelMinutes } from '../lib/travel';
import { useSportColor } from '../lib/useSportColor';
import { programWeek } from '../lib/week';
import { t } from '../i18n';

/** A short workout without equipment, in place of the one of the day. */
export function TravelPage() {
  const { account, error } = useAccount({ remembered: true });
  const history = useWorkouts({ remembered: true });
  const [minutes, setMinutes] = useState<TravelMinutes>(20);
  useSportColor(account?.profile?.sport);
  const title = t('Udhëtoj ose kam pak kohë');
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={title} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const { profile, health } = account;
  if (!profile || !['fitness', 'hiit', 'aerobics', 'crossfit', 'other'].includes(profile.sport ?? '')) return <Navigate to="/java-ime" replace />;

  const training = { today: todayIso(), workouts: history.workouts };
  const back = <p><Link className="button button--quiet button--small" to="/java-ime">{t('Kthehu te java ime')}</Link></p>;
  const hiit = profile.sport === 'hiit';
  if (profile.sport === 'aerobics' || (hiit && mayDoHiit(training))) {
    const program = (hiit ? buildHiitProgram : buildAerobicsProgram)(profile, health, training);
    // My week says why there is no program.
    if (program.status !== 'ready') return <Navigate to="/java-ime" replace />;
    return (
      <FormPage title={title}>
        <p className="lead">{t('Bëje orën tënde në {minutes} minuta, në vend të stërvitjes së ditës. Nuk të duhet asnjë pajisje.', { minutes: TRAVEL_CLASS })}</p>
        <ClassLink to={`${hiit ? '/ora-hiit' : '/ora-e-aerobise'}?minuta=${TRAVEL_CLASS}`} />
        <Missed />
        <StopSigns />
        {back}
      </FormPage>
    );
  }

  const result = travelWorkout(profile, health, training, minutes);
  if (result.status === 'doctor' || result.status === 'pregnancy') return <Navigate to="/java-ime" replace />;
  if (result.status === 'pain') {
    return (
      <FormPage title={title}>
        <p className="lead">{t('Me dhimbjet që ke shënuar, nuk kemi mjaft ushtrime pa pajisje. Ec {minutes} minuta, nëse ecja nuk të dhemb.', { minutes })}</p>
        {back}
      </FormPage>
    );
  }
  const [workout] = programWeek([result.workout]);
  return (
    <FormPage title={title}>
      <p className="lead">{hiit ? t('Pas orës HIIT duhen 48 orë pushim, prandaj sot bëj këtë stërvitje force. Nuk të duhet asnjë pajisje.') : t('Bëje këtë në vend të stërvitjes së ditës. Nuk të duhet asnjë pajisje.')}</p>
      <div className="travel">
        <Choice label={t('Sa minuta ke?')} options={travelMinutes.map((value) => ({ value, label: String(value) }))} value={minutes} onChange={setMinutes} />
        <div className="card">
          {workout.intro.map((line) => <p key={line} className="day-intro">{line}</p>)}
          <StartButton workout={{ ...workout, plans: workout.exercises.map((e) => e.plan) }} />
          <DayRows exercises={workout.exercises} />
          <p className="advice">{travelEffort(stageOf(profile, health, training))}</p>
        </div>
      </div>
      <Missed />
      <StopSigns />
      {back}
    </FormPage>
  );
}

const Missed = () => <p className="muted">{t('Kur udhëton, stërvitu së paku 2 herë në javë. Nëse ke humbur një stërvitje, vazhdo me të radhës dhe mos bëj dy në një ditë.')}</p>;
