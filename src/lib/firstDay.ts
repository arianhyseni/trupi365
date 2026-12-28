import type { Profile } from '../account/options';
import type { SavedWorkout } from './training';

/** Beginners who chose the gym and have not saved a workout yet. */
export const isFirstGymDay = ({ place, level }: Pick<Profile, 'place' | 'level'>, workouts: SavedWorkout[]) =>
  place === 'gym' && level === 'beginner' && workouts.length === 0;
