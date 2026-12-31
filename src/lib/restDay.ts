import type { Profile, SavedHealth } from '../account/options';
import { LOW_IMPACT_BMI, cardio } from '../data/fitnessProgram';
import { extraClassNames, workoutName } from '../data/plans';
import { t } from '../i18n';
import { buildAerobicsProgram, type AerobicsClass } from './aerobics';
import { addDays } from './date';
import { buildHiitProgram, type HiitClass } from './hiit';
import { stageOf } from './program';
import type { Training } from './progress';
import { weekStart } from './streak';
import { isHiit, type WeekWorkout } from './week';

// The trainer approved these rules on 28 December 2026. Ask before changing them.

/** What a member can do on a day without a workout. "hard" ones come once a week. */
export type RestChoice = 'easyWalk' | 'easyBike' | 'easySwim' | 'activeRest' | 'walk' | 'walkRun' | 'run' | 'bike' | 'hardRun' | 'hardBike' | 'aerobics' | 'hiit';

export interface RestOffer {
  id: RestChoice;
  /** One number, or the least and the most. */
  minutes: [number] | [number, number];
  /** Sore shoulders or a sore neck: swimming is not one of the ways to rest. */
  noSwim?: true;
}

type Health = SavedHealth | null;

/** The classes that come on top of the member's own program are never longer than this. */
const HIIT_MINUTES = 20;
const AEROBICS_MINUTES = 30;
const ACTIVE_REST: RestOffer['minutes'] = [15, 30];
/** Running starts short for everyone, because the site does not know how far the member runs. */
const RUN_MINUTES = 20;

export const bmiOf = ({ height_cm, weight_kg }: Profile) => (height_cm && weight_kg ? weight_kg / (height_cm / 100) ** 2 : 0);

/** Beginners, easy weeks, age, weight, a birth or a doctor's yes: only gentle movement. So do members whose answers are missing. */
export function isCareful(profile: Profile, health: Health, training: Training): boolean {
  const stage = stageOf(profile, health, training);
  return !health || health.needs_doctor || health.recent_birth === true || profile.birth_year === null || !profile.trained_lately
    || stage.level === 'beginner' || stage.easy || stage.gentle || stage.senior || bmiOf(profile) >= LOW_IMPACT_BMI;
}

export const mayRun = ({ sore_areas }: SavedHealth) => !sore_areas.some((area) => ['knees', 'hips', 'ankles', 'back'].includes(area));

/** Faster minutes and the running program are also for beginners. The rules for pain, a birth, a doctor's yes, age, weight and the easy weeks keep the other careful members at a steady pace. */
export function mayTryFaster(profile: Profile, health: Health, training: Training): boolean {
  if (!health || health.pregnancy || health.recent_birth || health.needs_doctor || !mayRun(health)) return false;
  if (profile.birth_year === null || bmiOf(profile) >= LOW_IMPACT_BMI) return false;
  const { easy, gentle, senior } = stageOf(profile, health, training);
  return !easy && !gentle && !senior;
}

/** HIIT and functional training are hard enough on their own. */
const mayGoHard = ({ sport }: Profile) => sport !== 'hiit' && sport !== 'crossfit';

const isAerobics = ({ exercises }: WeekWorkout) => exercises[0]?.plan.id === 'aerobics';
/** Legs, HIIT and classes with jumps need an easy day before and after them. */
const isHard = (workout: WeekWorkout) => isHiit(workout) || (isAerobics(workout)
  ? workout.name === t('Orë Hi-Lo')
  : workout.exercises.some((e) => e.sets > 0 && e.main.some((m) => m === 'quadriceps' || m === 'hamstring' || m === 'gluteal')));

/** Only the classes that came on top, under the name of a normal class, so each kind has weeks and progress of its own. */
function trainingFor(kind: keyof typeof extraClassNames, { today, workouts }: Training): Training {
  const name = extraClassNames[kind];
  return { today, workouts: workouts.filter((w) => workoutName(w.name) === workoutName(name)).map((w) => ({ ...w, name: 'extra' })) };
}

/** The aerobics class for a rest day. Null when the member should not have one. */
export function extraAerobics(profile: Profile, health: Health, training: Training): AerobicsClass | null {
  if (profile.sport === 'aerobics') return null;
  const minutes = profile.minutes > AEROBICS_MINUTES ? AEROBICS_MINUTES : profile.minutes;
  const own = trainingFor('aerobics', training);
  // Classes stay in their first, gentle form for the whole year after a birth.
  const program = buildAerobicsProgram({ ...profile, minutes }, health, health?.recent_birth ? { ...own, workouts: [] } : own);
  return program.status === 'ready' ? program.class : null;
}

/** The HIIT class for a rest day, always without jumps. */
export function extraHiit(profile: Profile, health: Health, training: Training): HiitClass | null {
  if (!mayGoHard(profile) || isCareful(profile, health, training)) return null;
  const minutes = profile.minutes > HIIT_MINUTES ? HIIT_MINUTES : profile.minutes;
  const program = buildHiitProgram({ ...profile, minutes }, health, trainingFor('hiit', training));
  return program.status === 'ready' ? program.class : null;
}

interface Week {
  /** The weekdays with a workout. 0 is Monday. */
  days: number[];
  workouts: WeekWorkout[];
}

/** The one day of the week for something hard: free, and with nothing hard on the days beside it. Null when there is none. */
export function hardDay({ days, workouts }: Week): number | null {
  const isHardOn = (day: number) => { const at = days.indexOf(day); return at >= 0 && isHard(workouts[at]); };
  return [0, 1, 2, 3, 4, 5, 6].find((day) => !days.includes(day) && !isHardOn((day + 6) % 7) && !isHardOn((day + 1) % 7)) ?? null;
}

/** Whether a HIIT class was written down less than 48 hours before or after this day, or anywhere in its week. */
function hadHiit(date: string, { workouts }: Training): boolean {
  const from = [weekStart(date), addDays(date, -2)].sort()[0];
  return workouts.some((w) => w.performed_on >= from && w.performed_on <= addDays(date, 2) && w.exercises.some((e) => e.id === 'hiit'));
}

const toFive = (n: number, least: number, most: number) => Math.min(most, Math.max(least, Math.round(n / 5) * 5));

/** Minutes for one rest day. To lose weight, they grow with the weeks like the walking goal. */
function minutesFor({ goal, minutes }: Profile, week: number, restDays: number, careful: boolean): number {
  if (goal === 'weight') return toFive(Math.min(cardio.goal, cardio.start + cardio.more * (week - 1)) / restDays, 15, 60);
  return Math.max(ACTIVE_REST[0], Math.min(minutes, careful ? 20 : 30));
}

/** Two or three things to choose from on this rest day, the easiest first. */
export function restOffers(day: number, week: Week, profile: Profile, health: Health, training: Training): RestOffer[] {
  if (health?.pregnancy || (health?.needs_doctor && !health.doctor_agreed)) return [];
  const stage = stageOf(profile, health, training);
  const free = [0, 1, 2, 3, 4, 5, 6].filter((d) => !week.days.includes(d));
  const swim = !health?.sore_areas.some((area) => area === 'shoulders' || area === 'neck');
  // After two hard workouts, in an easier week, or when it is the only free day, there is nothing but rest.
  if (stage.tired || stage.easierWeek || free.length === 1) {
    return (['easyWalk', 'easyBike', ...(swim ? ['easySwim' as const] : [])] as const).map((id) => ({ id, minutes: ACTIVE_REST }));
  }
  const careful = isCareful(profile, health, training);
  const minutes = minutesFor(profile, stage.week, free.length, careful);
  const offers: RestOffer[] = [{ id: 'activeRest', minutes: ACTIVE_REST, ...(!swim && { noSwim: true }) }];
  const aerobics = extraAerobics(profile, health, training);
  const addAerobics = () => { if (aerobics) offers.push({ id: 'aerobics', minutes: [aerobics.minutes] }); };
  if (careful) {
    offers.push({ id: 'walk', minutes: [minutes] });
    addAerobics();
    return offers;
  }

  const advanced = stage.level === 'advanced';
  const running = mayRun(health!);
  const strong = profile.goal === 'strength' || profile.goal === 'muscle';
  const date = addDays(weekStart(training.today), day);
  const hard = mayGoHard(profile) && day === hardDay(week) && !hadHiit(date, training);
  // A sore knee, hip, ankle or back is no place for a hard run or ride.
  if (hard && advanced && running) offers.push({ id: !strong ? 'hardRun' : 'hardBike', minutes: [toFive(minutes / 2, 10, 20)] });
  else {
    const run: RestChoice[] = running ? [advanced ? 'run' : 'walkRun'] : [];
    const choices: RestChoice[] = strong ? ['bike', 'walk', ...run] : [...run, 'bike', 'walk'];
    const id = choices[free.indexOf(day) % choices.length];
    offers.push({ id, minutes: [run.includes(id) ? Math.min(RUN_MINUTES, minutes) : minutes] });
  }
  const hiit = hard ? extraHiit(profile, health, training) : null;
  if (hiit) offers.push({ id: 'hiit', minutes: [hiit.minutes] });
  else addAerobics();
  return offers;
}

