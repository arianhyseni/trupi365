import type { Profile, SavedHealth } from '../account/options';
import track from '../assets/objects/track.webp';
import { todayIso } from '../lib/date';
import { RUNS_A_WEEK, runState } from '../lib/run5k';
import type { SavedWorkout } from '../lib/training';
import { t } from '../i18n';
import { PicLink } from './Pic';

/** The way to the program from walking to 5 km, for members who may run. */
export function RunPad({ profile, health, workouts }: { profile: Profile; health: SavedHealth | null; workouts: SavedWorkout[] }) {
  const state = runState(profile, health, { today: todayIso(), workouts });
  if (!state) return null;
  const { next, behind, finished } = state;
  return (
    <PicLink
      colors="run" image={track} size={250} title={t('5 km në 8 javë')} to="/vrapimi"
      label={finished || !behind ? t('Vrapim') : t('Java {week}, vrapimi {number}', { week: Math.floor(next / RUNS_A_WEEK) + 1, number: (next % RUNS_A_WEEK) + 1 })}
    />
  );
}
