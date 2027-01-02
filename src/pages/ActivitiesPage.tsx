import { useState } from 'react';
import { Navigate } from 'react-router';
import type { Account } from '../account/data';
import type { Profile } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import calendar from '../assets/objects/calendar.webp';
import plate from '../assets/bar/plate.webp';
import stopwatch from '../assets/objects/stopwatch.webp';
import bottle from '../assets/objects/gym-bottle.webp';
import { AskFirst } from '../components/Before';
import { FunctionalPlan } from '../components/FunctionalPlan';
import { LoadProblem } from '../components/LoadProblem';
import { Pic, PicLink } from '../components/Pic';
import { Poster } from '../components/Poster';
import { RunOffer } from '../components/RunOffer';
import { Sheet } from '../components/Sheet';
import { StartButton } from '../components/StartButton';
import { extraClassNames } from '../data/plans';
import { sportLooks } from '../data/sportLooks';
import { mustAsk } from '../lib/cautions';
import { todayIso } from '../lib/date';
import { buildFunctionalProgram } from '../lib/functional';
import type { Training } from '../lib/progress';
import type { SavedWorkout } from '../lib/training';
import { useSportColor } from '../lib/useSportColor';
import { functionalWorkouts, type WeekWorkout } from '../lib/week';
import { isNameOf } from '../i18n/workoutNames';
import { t } from '../i18n';

/** The shortest walk with faster minutes. */
const LEAST_WALK = 20;

/** Every sport and activity of the site, for every member. What to be careful with is said before each one starts. */
export function ActivitiesPage() {
  const { account, error } = useAccount({ remembered: true });
  const history = useWorkouts({ remembered: true });
  useSportColor(account?.profile?.sport);
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={t('Aktivitetet')} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (!account.profile) return <Navigate to="/java-ime" replace />;
  return <Activities profile={account.profile} health={account.health} workouts={history.workouts} />;
}

function Activities({ profile, health, workouts }: { profile: Profile; health: Account['health']; workouts: SavedWorkout[] }) {
  const [functional, setFunctional] = useState(false);
  return (
    <section className="all-activities">
      <title>{t('Aktivitetet') + ', Trupi365'}</title>
      <Poster title={t('Aktivitetet')} image={sportLooks.crossfit.alone} size={[190, 360]} out={[20, 0]}>
        <p>{t('Të gjitha janë të hapura për ty. Vijnë mbi programin tënd dhe nuk e ndryshojnë.')}</p>
      </Poster>
      <div className="week-part">
        <div className="pics">
          <RunOffer {...{ profile, health, workouts }} />
          <PicLink colors="travel" image={bottle} size={130} label={t('Ecje')} title={t('1 minutë shpejt, 3 lehtë')} to={`/ecja?minuta=${Math.max(LEAST_WALK, profile.minutes)}`} />
          <PicLink colors="swim" image={sportLooks.swimming.alone} size={190} label={t('Noti')} title={t('6 javë në pishinë')} to="/noti" />
          <PicLink colors="year" image={sportLooks.aerobics.alone} size={220} label={t('Aerobi')} title={t('Orë pa kërcime')} to="/ora-e-aerobise?shtese=1" />
          <PicLink colors="sleep" image={sportLooks.hiit.alone} size={190} label="HIIT" title={t('Orë pa kërcime')} to="/ora-hiit?shtese=1" />
          <Pic colors="activities" image={sportLooks.crossfit.alone} size={190} label={t('Stërvitje funksionale')} title={t('Forcë dhe rrethe')} aria-haspopup="dialog" onClick={() => setFunctional(true)} />
          <PicLink colors="timer" image={stopwatch} size={200} label="Tabata" title={t('Kohëmatësi')} to="/kohematesi" />
          <PicLink colors="exercises" image={plate} size={170} label={t('Fitnes')} title={t('Ushtrime dhe stërvitje të gatshme')} to="/ushtrimet" />
          <PicLink colors="calendar" image={calendar} size={200} label={t('Shëno')} title={t('Biçikletë, futboll, joga ose tjetër')} to="/kalendari/aktivitet" />
        </div>
      </div>
      {functional && <FunctionalSheet {...{ profile, health }} training={{ today: todayIso(), workouts }} onClose={() => setFunctional(false)} />}
    </section>
  );
}

/** One workout of functional training on top of the week. They take turns. */
function functionalExtra(profile: Profile, health: Account['health'], training: Training): WeekWorkout | null {
  const program = buildFunctionalProgram(profile, health, training);
  if (program.status !== 'ready') return null;
  const all = functionalWorkouts(program.workouts);
  const done = training.workouts.filter((w) => isNameOf(extraClassNames.functional, w.name)).length;
  return { ...all[done % all.length], name: t(extraClassNames.functional) };
}

function FunctionalSheet({ profile, health, training, onClose }: { profile: Profile; health: Account['health']; training: Training; onClose: () => void }) {
  const reason = mustAsk(health);
  const [workout] = useState(() => functionalExtra(profile, health, training));
  return (
    <Sheet title={t('Stërvitje funksionale')} onClose={onClose}>
      {reason ? <AskFirst reason={reason} /> : !workout ? <p>{t('Pa ushtrimet që i ngarkojnë pjesët që të dhembin, mbeten shumë pak. Zgjidh një aktivitet tjetër.')}</p> : (
        <div className="all-activities__plan">
          <StartButton workout={{ ...workout, plans: workout.exercises.map((e) => e.plan) }} />
          {workout.intro.map((text) => <p key={text}>{text}</p>)}
          <FunctionalPlan workout={workout} />
        </div>
      )}
    </Sheet>
  );
}
