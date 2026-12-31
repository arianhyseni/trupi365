import track from '../assets/objects/track.webp';
import type { Profile, SavedHealth } from '../account/options';
import { t } from '../i18n';
import { todayIso } from '../lib/date';
import { GOAL_STEP, isOffered, placeOf, runPlan } from '../lib/runPlan';
import type { SavedWorkout } from '../lib/training';
import { PicLink } from './Pic';

/** The way from "Java ime" to the running program, for members who may run. */
export function RunOffer({ profile, health, workouts }: { profile: Profile; health: SavedHealth | null; workouts: SavedWorkout[] }) {
  const plan = runPlan(profile, health, { today: todayIso(), workouts });
  if (!plan || !isOffered(profile, plan)) return null;
  const title = plan.last === 0 ? t('Nga zero në 5 km') : plan.next === GOAL_STEP ? t('Vrapo 5 km') : t('Java {week}, vrapimi {run}', placeOf(plan.next));
  return <PicLink colors="run" image={track} size={230} label={t('Vrapimi')} title={title} to="/vrapimi" />;
}
