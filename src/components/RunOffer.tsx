import track from '../assets/objects/track.webp';
import type { Profile, SavedHealth } from '../account/options';
import { t } from '../i18n';
import { runCaution, runLevel } from '../lib/cautions';
import { todayIso } from '../lib/date';
import { GOAL_STEP, placeOf, runPlan } from '../lib/runPlan';
import type { SavedWorkout } from '../lib/training';
import { PicLink } from './Pic';

/** The way to running, for every member. It says when the body has run enough for now. */
export function RunOffer({ profile, health, workouts = [] }: { profile: Profile; health: SavedHealth | null; workouts?: SavedWorkout[] }) {
  const training = { today: todayIso(), workouts };
  const { last, next } = runPlan(workouts);
  const title = runCaution(training, runLevel(profile, health, training)) ? t('Sot më mirë pusho') : last === 0 ? t('Nga zero në 5 km') : next === GOAL_STEP ? t('Vrapo 5 km') : t('Java {week}, vrapimi {run}', placeOf(next));
  return <PicLink colors="run" image={track} size={230} label={t('Vrapimi')} title={title} to="/vrapimi" />;
}
