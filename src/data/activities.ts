import type { Text } from '../i18n';
import { isNameOf } from '../i18n/workoutNames';

/** Something else a member did, saved as a workout with one exercise: its time, and the distance when there is one. */
export interface Activity {
  id: string;
  name: Text;
  /** The exercise whose picture it has, and whose muscles it works. */
  like: string;
  distance?: true;
  /** The site leads it with a clock, or it comes from a watch, so it is not in the list to choose from. */
  guided?: true;
  /** Nobody knows which muscles it worked, so it colors none. */
  noMuscles?: true;
}

/** A walk with a fast minute now and then. */
export const FASTER_WALK = 'activity-walk-faster';
/** A run of the program that leads beginners to 30 minutes. */
export const RUN_PLAN = 'activity-run-plan';
/** A swim of the six-week program. */
export const SWIM_PLAN = 'activity-swim-plan';
/** Training that a watch recorded and nobody wrote down. */
export const WATCH_TRAINING = 'activity-watch';

// Draft content. The trainer still has to approve the muscles.
export const activities: Activity[] = [
  { id: 'activity-walk', name: 'Ecje', like: 'treadmillWalk', distance: true },
  { id: FASTER_WALK, name: 'Ecje me ritëm të ndryshuar', like: 'treadmillWalk', distance: true, guided: true },
  { id: 'activity-run', name: 'Vrapim', like: 'buttKicks', distance: true },
  { id: RUN_PLAN, name: 'Vrapim me program', like: 'buttKicks', distance: true, guided: true },
  { id: SWIM_PLAN, name: 'Not me program', like: 'free', guided: true },
  { id: 'activity-bike', name: 'Biçikletë', like: 'bike', distance: true },
  { id: 'activity-hike', name: 'Ecje në mal', like: 'stairClimber', distance: true },
  { id: 'activity-rope', name: 'Kërcim me litar', like: 'jumpRope' },
  { id: 'activity-dance', name: 'Vallëzim', like: 'starJump' },
  { id: 'activity-football', name: 'Futboll', like: 'skaterJump' },
  { id: 'activity-yoga', name: 'Joga', like: 'birdDog' },
  { id: WATCH_TRAINING, name: 'Stërvitje nga ora', like: 'curl', guided: true, noMuscles: true },
  { id: 'activity-other', name: 'Aktivitet tjetër', like: 'jumpingJack' },
];

/** The longest activity in minutes. The database takes no more. */
export const LONGEST_ACTIVITY = 600;
/** The farthest one, in meters. */
export const FARTHEST_ACTIVITY = 500_000;

const light = ['activity-walk', FASTER_WALK, 'activity-yoga'];
/** Walks and yoga are rest. They stay in the calendar, but are never counted as workouts. */
export const isLight = ({ exercises }: { exercises: { id: string }[] }) => exercises.length > 0 && exercises.every((e) => light.includes(e.id));

const byId = new Map(activities.map((a) => [a.id, a]));
export const activityOf = (id: string) => byId.get(id);
export const isActivityId = (id: string) => byId.has(id);
/** Whether a saved workout with this name is an activity. */
export const isActivity = (name: string) => activities.some((a) => isNameOf(a.name, name));
