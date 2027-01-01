import type { Profile, SavedHealth } from '../account/options';
import {
  CIRCUIT_MINUTES, CIRCUIT_REST, FEWEST_SETS, GENTLE_AGE, LOW_IMPACT_BMI, MAX_EXERCISES, MIN_EXERCISES, MUSCLE_MOST_SETS, ONLY_BIG_MINUTES, SENIOR_AGE, SHORT_REST, SMALL_WEEKLY_SETS,
  added, afterBirthReps, bigMuscles, bodyReps, cardio, changingSlots, circuitStrengthReps, coolDownMinutes, equals, exerciseMinutes, firstWeightDoses, gentleReps, harderVersion, holdSeconds, lightReps,
  notAfterBirth, notForSeniors, perSideReps, programExercises, seniorRest, setsByLevel, slotChoices, smallSlots, warmUpMinutes, weeklySets, weightDoses,
  type ProgramExercise, type ProgramExerciseId, type Range, type Slot,
} from '../data/fitnessProgram';
import { roundReps, roundRests } from '../data/functionalProgram';
import type { Muscle } from '../data/muscles';
import { levelOrder, type PushStart } from '../data/startTest';
import { isSplit, splitOf, splits, strengthDays, suggestions, type SplitId, type WorkoutPlan } from '../data/splits';
import { partsOf } from './date';
import { coolDownFor } from './guide';
import { readGuide } from './guideMemory';
import { EASY_WEEKS, blockOf, comebackOf, isEasierWeek, isMastered, isTired, isTooHard, programWeek, type Comeback, type Training } from './progress';
import { setsPerMuscle } from './volume';
import { t } from '../i18n';

/** Loaded repetitions are slower. */
const SECONDS_PER_LOADED_REP = 4;
const SECONDS_PER_REP = 3;

export interface ProgramItem {
  id: ProgramExerciseId;
  /** What the exercise is there for. It can be swapped for another one with the same slot. */
  slot: Slot;
  sets: number;
  /** One number for seconds, two for a range of repetitions. */
  amount: readonly [number] | readonly [number, number];
  unit: 'reps' | 'seconds';
  perSide: boolean;
  loaded: boolean;
  rest: number;
}

export interface ProgramWorkout {
  name: string;
  circuit: boolean;
  warmUp: number;
  coolDown: number;
  items: ProgramItem[];
}

export type Program =
  | { status: 'ready'; split: SplitId; /** The strength workouts of this week. Some splits have fewer than training days. */ workouts: ProgramWorkout[] }
  /** A doctor has to agree first. */
  | { status: 'doctor' }
  /** Needs a specialist, so there is no program even after a doctor agrees. */
  | { status: 'pregnancy' }
  /** The painful areas rule out too many exercises. */
  | { status: 'pain' };

type Picked = Pick<ProgramItem, 'id' | 'slot'>;
type Answers = Pick<Profile, 'member_number' | 'goal' | 'level' | 'place' | 'equipment' | 'days_per_week' | 'minutes' | 'birth_year' | 'trained_lately' | 'program_from'> & Partial<Pick<Profile, 'push_start'>> & { /** The split the member chose. Without it, or when it does not suit them, the site chooses. */ split?: string | null; /** Away from home and gym, so without any equipment. */ travel?: true; /** In a round of functional training, which has its own repetitions and rest. */ round?: true };
type Health = Pick<SavedHealth, 'needs_doctor' | 'doctor_agreed' | 'doctor_agreed_on' | 'pregnancy' | 'recent_birth' | 'sore_areas'>;

/** Where the member stands: their answers together with their age, health and training so far. */
export interface Stage extends Answers {
  sore: SavedHealth['sore_areas'];
  /** The week of the program, from 1. */
  week: number;
  /** The first weeks of someone who did not train lately or gave birth. */
  easy: boolean;
  afterBirth: boolean;
  /** The first weeks from the age of 40. */
  gentle: boolean;
  senior: boolean;
  /** One set less of everything, after some weeks of normal training. */
  easierWeek: boolean;
  /** The same, after two hard workouts in a row. */
  tired: boolean;
  /** The same, while the member comes back from a break. */
  returning: Comeback | null;
  /** Results alone decide when these members move up, not how easy it felt. */
  careful: boolean;
  /** Doses changed in the admin panel leave too few exercises in these minutes, so the member keeps the first ones. */
  firstDoses?: boolean;
  training: Training;
}

/** From 65, after a birth and with a doctor's yes, nobody skips the lighter workouts. */
export const mayTrainAsUsual = (senior: boolean, health: Pick<SavedHealth, 'needs_doctor' | 'recent_birth'> | null) => !senior && !health?.needs_doctor && !health?.recent_birth;

/** The hard workout that made the next one lighter. */
export const tiredBy = ({ today, workouts }: Training) => `hard ${workouts.find((w) => w.performed_on <= today)?.performed_on}`;

/** One set less of everything, for whatever reason. */
export const isLighter = (stage: Pick<Stage, 'easierWeek' | 'tired' | 'returning'>) => stage.easierWeek || stage.tired || stage.returning !== null;

export function stageOf(profile: Answers, health: Health | null, training: Training): Stage {
  const { birth_year, trained_lately, program_from } = profile;
  const birth = health?.recent_birth === true;
  // After a birth, the first weeks count from the doctor's yes.
  const agreed = birth ? health.doctor_agreed_on : null;
  const from = agreed && agreed > program_from ? agreed : program_from;
  const age = birth_year === null ? 0 : partsOf(training.today).year - birth_year;
  const senior = age >= SENIOR_AGE;
  // The same members keep the lighter start, whatever they pressed.
  const normal = mayTrainAsUsual(senior, health) ? readGuide(profile.member_number).normal ?? [] : [];
  const beginner = profile.level === 'beginner' || health?.needs_doctor === true;
  const { week, again } = programWeek(training, from, beginner, normal);
  const starting = week <= EASY_WEEKS;
  const easy = starting && (birth || trained_lately === false || (again && beginner));
  // Members who needed a doctor's yes stay beginners, whatever level they chose.
  const level = health?.needs_doctor || easy ? 'beginner' : profile.level;
  // The same members don't start with full push-ups because of an earlier test.
  const push_start = profile.push_start === 'full' && (health?.needs_doctor || easy) ? 'knee' : profile.push_start;
  const gentle = starting && age >= GENTLE_AGE;
  const easierWeek = level !== 'beginner' && isEasierWeek(training);
  const comeback = comebackOf(training);
  const returning = comeback && !normal.includes(comeback.last) ? comeback : null;
  return {
    ...profile, level, push_start,
    sore: health?.sore_areas ?? [], week, easy, training,
    afterBirth: starting && birth,
    gentle, senior, easierWeek,
    tired: !easierWeek && !returning && isTired(training) && !normal.includes(tiredBy(training)),
    returning,
    careful: easy || gentle || senior || health?.needs_doctor === true,
  };
}

export function buildFitnessProgram(profile: Answers, health: Health | null, training: Training): Program {
  if (health?.pregnancy) return { status: 'pregnancy' };
  if (health?.needs_doctor && !health.doctor_agreed) return { status: 'doctor' };

  const stage = stageOf(profile, health, training);
  const chosen = isSplit(profile.split) && offers(profile.split, stage) && isFull(buildWeek(profile.split, stage), stage) ? [profile.split] : [];
  for (const split of [...chosen, ...suggestedSplits(stage)]) {
    const workouts = buildWeek(split, stage);
    if (workouts) return { status: 'ready', split, workouts };
  }
  return { status: 'pain' };
}

/** More strength days than this in a week are only for members with experience, and never from 65. */
const MOST_CAREFUL_DAYS = 4;

/** Whether the member's days, level, age, time and place allow this split. Pain is not checked here. */
function offers(id: SplitId, { days_per_week, level, senior, minutes, place, equipment }: Stage): boolean {
  const split = splitOf(id);
  if (!split.weeks[days_per_week]) return false;
  if (senior && (split.from || strengthDays(id, days_per_week) > MOST_CAREFUL_DAYS)) return false;
  if (level === 'beginner' && strengthDays(id, days_per_week) > MOST_CAREFUL_DAYS) return false;
  if (split.from && levelOrder.indexOf(level) < levelOrder.indexOf(split.from)) return false;
  if (minutes < (split.minutes ?? 0)) return false;
  return !split.needs || place !== 'home' || (split.needs === 'weights' && equipment.includes('dumbbells'));
}

const suggestedSplits = (stage: Stage) => suggestions[stage.days_per_week].filter((id) => offers(id, stage));

/** The splits this member can choose from for their number of days, with the suggested one first. */
export function splitChoices(profile: Answers, health: Health | null, training: Training): SplitId[] {
  const stage = stageOf(profile, health, training);
  const suggested = suggestedSplits(stage).find((id) => buildWeek(id, stage));
  const others = (Object.keys(splits) as SplitId[]).filter((id) => id !== suggested && !splitOf(id).hidden && offers(id, stage) && isFull(buildWeek(id, stage), stage));
  return suggested ? [suggested, ...others] : others;
}

/** Little time can leave out a big muscle, and together with pain a third exercise. Then only the suggested split is used. */
function isFull(week: ProgramWorkout[] | null, { sore }: Stage): boolean {
  if (!week || week.some(({ items }) => items.length < MIN_EXERCISES)) return false;
  const sets = weekSets(week.map((w) => w.items));
  return sore.length > 0 || bigMuscles.every((muscle) => sets[muscle]);
}

const weekSets = (week: ProgramItem[][]) => setsPerMuscle(week.flat().map(({ id, sets }) => ({ ...programExercises[id], sets })));

/** This week's strength workouts, or null when pain leaves one of them too short. */
function buildWeek(split: SplitId, normal: Stage): ProgramWorkout[] | null {
  const plans = splitOf(split).weeks[normal.days_per_week]!;
  const picks = plans.map((plan) => pickExercises(plan, normal));
  if (picks.some((workout, i) => workout.length < MIN_EXERCISES || (plans[i].main && workout[0].id !== plans[i].main))) return null;

  const days = strengthDays(split, normal.days_per_week);
  // How often a week each workout comes, which is less than once when there are more workouts than days.
  const times = days / plans.length;
  const stagesFrom = (stage: Stage) => plans.map(({ dose }) => (dose ? { ...stage, goal: dose } : stage));
  let stages = stagesFrom(normal);
  let fitted = fitToTime(picks, normal, stages, times);
  if (fitted.some((workout) => workout.length < MIN_EXERCISES)) {
    const first = { ...normal, firstDoses: true };
    stages = stagesFrom(first);
    fitted = fitToTime(picks, first, stages, times);
  }
  const items = progress(vary(fitted, plans, stages), stages);
  const { minutes, week } = normal;
  const all = plans.map(({ name }, i): ProgramWorkout => ({
    name,
    circuit: isCircuit(normal),
    warmUp: warmUpMinutes[minutes],
    coolDown: coolDownFor(coolDownMinutes[minutes], normal.senior),
    items: items[i],
  }));
  // The workouts take turns, also from one week to the next.
  return Array.from({ length: days }, (_, day) => all[((week - 1) * days + day) % all.length]);
}

/** Other exercises that fit the same slot and this member, with the same number of sets. `used` is what the workout already has. */
export function swapChoices({ id, slot, sets }: Pick<ProgramItem, 'id' | 'slot' | 'sets'>, used: string[], profile: Answers, health: Health | null, training: Training): ProgramItem[] {
  const stage = stageOf(profile, health, training);
  return slotChoices[slot]
    .filter((choice) => choice !== id && !used.includes(choice) && suits(choice, stage))
    .map((choice) => withDose({ id: choice, slot }, sets, stage));
}

/** From 65, everyone rests fully, so short workouts have fewer sets instead. */
const isCircuit = ({ minutes, senior, round }: Pick<Stage, 'minutes' | 'senior' | 'round'>) => round || (minutes <= CIRCUIT_MINUTES && !senior);

function pickExercises({ slots, main }: WorkoutPlan, stage: Stage): Picked[] {
  const picked: Picked[] = main && suits(main, stage) ? [{ id: main, slot: slots[0] }] : [];
  for (const slot of slots.slice(picked.length)) {
    const id = slotChoices[slot].find((choice) => suits(choice, stage) && !picked.some((p) => p.id === choice));
    if (id) picked.push({ id, slot });
  }
  return picked.length > MAX_EXERCISES ? picked.filter((p) => p.slot !== 'balance') : picked;
}

/** Shares no factor with the numbers of choices, so it spreads members without making two of them the same. */
const SPREAD = 1_000_003;

/**
 * Gives each member their own mix of equally good exercises, by reading the member number digit by digit: one digit for each exercise.
 * Two members with the same answers only get the same mix when their numbers differ by a multiple of all possible mixes.
 */
function vary(week: ProgramItem[][], plans: WorkoutPlan[], stages: Stage[]): ProgramItem[][] {
  let rest = stages[0].member_number * SPREAD;
  return week.map((start, day) => {
    const stage = stages[day];
    const items = [...start];
    items.forEach((item, i) => {
      if (i === 0 && plans[day].main) return;
      const choices = [item.id, ...(equals[item.id] ?? [])]
        .filter((id) => id === item.id || (suits(id, stage) && !tooEasy(id, stage) && !items.some((other) => other.id === id)))
        .map((id) => withDose({ id, slot: item.slot }, item.sets, stage))
        .filter((choice) => fits(items, i, choice, stage));
      const block = changingSlots.includes(item.slot) ? blockOf(stage.week) : 0;
      items[i] = choices[((rest % choices.length) + block) % choices.length];
      rest = Math.floor(rest / choices.length);
      items[i] = withAdded(items, i, item, choices.length, stage);
    });
    return items;
  });
}

/** Some members get an exercise that was added later. Everyone else keeps what they have, so an approval doesn't mix up all programs. */
function withAdded(items: ProgramItem[], at: number, { id, slot, sets }: ProgramItem, others: number, stage: Stage): ProgramItem {
  const extra = (added[id] ?? [])
    .filter((choice) => suits(choice, stage) && !items.some((item) => item.id === choice))
    .map((choice) => withDose({ id: choice, slot }, sets, stage))
    .filter((choice) => fits(items, at, choice, stage));
  return extra[(stage.member_number + at) % (others + extra.length)] ?? items[at];
}

/** Moves members on to the harder versions they have earned, and gives one set less in an easier week or after hard workouts. */
function progress(week: ProgramItem[][], stages: Stage[]): ProgramItem[][] {
  return week.map((start, day) => {
    const stage = stages[day];
    const items = [...start];
    items.forEach((item, i) => {
      const free = (id: ProgramExerciseId) => !items.some((other) => other.id === id);
      const harder = withDose({ id: earned(item, stage, free), slot: item.slot }, item.sets, stage);
      if (fits(items, i, harder, stage)) items[i] = harder;
    });
    return isLighter(stage) ? items.map((item) => ({ ...item, sets: Math.max(1, item.sets - 1) })) : items;
  });
}

/** Someone who can do the harder version does not get the easier one as a variation. */
export function tooEasy(id: ProgramExerciseId, stage: Stage): boolean {
  const harder = harderVersion[id];
  return stage.level !== 'beginner' && harder !== undefined && suits(harder, stage);
}

/** The hardest version the member has worked up to. The level does not matter, because the results do. */
export function earned({ id, slot }: Picked, stage: Stage, free: (id: ProgramExerciseId) => boolean): ProgramExerciseId {
  const harder = harderVersion[id];
  if (!harder || stage.easy || !free(harder) || !suits(harder, stage, true)) return id;
  const range = (exercise: ProgramExerciseId) => withDose({ id: exercise, slot }, 1, stage).amount as Range;
  if (!isMastered(stage.training, id, range(id), stage.careful) || isTooHard(stage.training, harder, range(harder))) return id;
  return earned({ id: harder, slot }, stage, free);
}

const availableSeconds = ({ minutes }: Stage) => exerciseMinutes[minutes] * 60;
const totalSeconds = (items: ProgramItem[]) => items.reduce((sum, item) => sum + secondsFor(item), 0);
const fits = (items: ProgramItem[], at: number, choice: ProgramItem, stage: Stage) =>
  totalSeconds(items.map((item, i) => (i === at ? choice : item))) <= availableSeconds(stage);

/** The rules for pain, age and the weeks after a birth. */
export function isSafe(id: ProgramExerciseId, { sore, afterBirth, senior }: Pick<Stage, 'sore' | 'afterBirth' | 'senior'>): boolean {
  const exercise: ProgramExercise = programExercises[id];
  if (afterBirth && (exercise.barbell || notAfterBirth.includes(id))) return false;
  if (senior && notForSeniors.includes(id)) return false;
  return !exercise.avoid.some((area) => sore.includes(area));
}

export function suits(id: ProgramExerciseId, stage: Stage, anyLevel = false): boolean {
  const exercise: ProgramExercise = programExercises[id];
  if (!isSafe(id, stage) || (exercise.barbell && isCircuit(stage))) return false;
  if (!anyLevel && !fitsLevel(id, stage)) return false;
  return needsMet(id, stage);
}

/** Push-ups from the easiest to the hardest. */
const pushUpOrder: Record<PushStart, ProgramExerciseId[]> = {
  wall: ['wallPushUp'],
  knee: ['kneePushUp', 'inclinePushUp'],
  full: ['pushUp', 'wideGripPushUp', 'declinePushUp'],
};
const pushStarts = Object.keys(pushUpOrder) as PushStart[];

/** The level decides, but for push-ups the test counts more. */
function fitsLevel(id: ProgramExerciseId, { level, push_start }: Stage): boolean {
  const kind = push_start && pushStarts.findIndex((start) => pushUpOrder[start].includes(id));
  if (push_start && kind! >= 0) {
    if (kind! > pushStarts.indexOf(push_start)) return false;
    if (id === 'pushUp') return true;
  }
  const { from }: ProgramExercise = programExercises[id];
  return !from || levelOrder.indexOf(level) >= levelOrder.indexOf(from);
}

/** Whether the member has what the exercise needs. */
export const needsMet = (id: ProgramExerciseId, stage: Stage): boolean => hasEquipment(programExercises[id] as ProgramExercise, stage);

export function hasEquipment({ needs }: Pick<ProgramExercise, 'needs'>, stage: Stage): boolean {
  const { place, equipment } = stage;
  // Members who swim also train in a gym.
  const has = stage.travel ? [] : place === 'home' ? ['home', ...equipment] : ['gym'];
  return !needs || needs.some((need) => has.includes(need));
}

/**
 * Takes exercises in order until the minutes are used, then spends what is left on sets for muscles that need more in the week.
 * `stages` are the same as `stage`, with the goal of each workout. `times` is how often a week each workout comes.
 */
function fitToTime(week: Picked[][], stage: Stage, stages: Stage[], times: number): ProgramItem[][] {
  const { level, goal, senior, gentle } = stage;
  const available = availableSeconds(stage);
  const { usual, most: normalMost } = setsByLevel[level];
  const forMuscle = goal === 'muscle' && level !== 'beginner' && !isCircuit(stage);
  const most = forMuscle ? MUSCLE_MOST_SETS : normalMost;

  const take = (picks: Picked[], sets: number, own: Stage) => {
    const items: ProgramItem[] = [];
    for (const pick of picks.slice(0, MAX_EXERCISES)) {
      const next = [...items, withDose(pick, forMuscle && smallSlots.includes(pick.slot) ? Math.min(sets, FEWEST_SETS) : sets, own)];
      if (totalSeconds(next) > available) break;
      items.push(next[next.length - 1]);
    }
    return items;
  };

  const workouts = week.map((all, day) => {
    const own = stages[day];
    const big = all.filter((pick) => !smallSlots.includes(pick.slot));
    const picks = forMuscle && stage.minutes <= ONLY_BIG_MINUTES && big.length >= MIN_EXERCISES ? big : all;
    // Fewer sets rather than fewer than three exercises.
    let items = take(picks, usual, own);
    for (let sets = usual - 1; items.length < MIN_EXERCISES && sets >= (senior || gentle ? 1 : FEWEST_SETS); sets--) items = take(picks, sets, own);
    return items;
  });

  if (isCircuit(stage)) {
    // Everyone in a circuit does the same number of rounds.
    return workouts.map((start) => {
      let items = start;
      for (;;) {
        const more = items.map((item) => ({ ...item, sets: item.sets + 1 }));
        if (more[0].sets > normalMost || totalSeconds(more) > available) break;
        items = more;
      }
      return items;
    });
  }

  const goalSets = weeklySets[level === 'beginner' || senior ? 'beginner' : forMuscle && level === 'advanced' ? 'muscleAdvanced' : goal];
  for (;;) {
    const done = weekSets(workouts);
    const missing = (muscle: Muscle) => Math.max(0, (bigMuscles.includes(muscle) ? goalSets : SMALL_WEEKLY_SETS) - (done[muscle] ?? 0) * times);
    let best: ProgramItem | null = null;
    let bestNeed = 0;
    for (const items of workouts) for (const item of items) {
      if (item.sets >= most || totalSeconds(items) + secondsFor({ ...item, sets: 1 }) > available) continue;
      const main: readonly Muscle[] = programExercises[item.id].main;
      // Big muscles come first. Among equals, the exercise with fewer sets, then the earlier one.
      const need = Math.max(...main.map((m) => missing(m) * (bigMuscles.includes(m) ? 10 : 1))) - item.sets / 100;
      if (main.some((m) => missing(m) > 0) && need > bestNeed) { best = item; bestNeed = need; }
    }
    if (!best) break;
    best.sets++;
  }
  return workouts;
}

export const withDose = ({ id, slot }: Picked, sets: number, stage: Stage): ProgramItem => ({ id, slot, ...doseOf(programExercises[id] as ProgramExercise, sets, stage) });

/** Repetitions or seconds, and the rest, of an exercise of this kind for this member. */
export function doseOf(exercise: Pick<ProgramExercise, 'load' | 'perSide' | 'reps'>, sets: number, stage: Stage): Omit<ProgramItem, 'id' | 'slot'> {
  const { goal, level, senior, gentle, afterBirth, firstDoses } = stage;
  const { load } = exercise;
  const doses = firstDoses ? firstWeightDoses : weightDoses;
  const weight = doses[level === 'beginner' ? 'beginner' : goal];
  const perSide = exercise.perSide ?? false;
  const loaded = load === 'weight';
  const base = { sets, perSide, rest: restFor(), loaded };
  if (load === 'hold') return { ...base, amount: [holdSeconds[level]], unit: 'seconds' };
  return { ...base, amount: exercise.reps ?? repsFor(), unit: 'reps' };

  function restFor(): number {
    if (stage.round) return roundRests[senior ? 'senior' : level];
    if (isCircuit(stage)) return CIRCUIT_REST;
    if (senior) return loaded ? seniorRest.weight : seniorRest.other;
    return loaded ? weight.rest : SHORT_REST;
  }

  function repsFor(): Range {
    if (stage.round && !afterBirth && !senior && !gentle) return perSide ? perSideReps : roundReps;
    if (load === 'light') return lightReps;
    if (load === 'body') return perSide ? perSideReps : senior ? gentleReps : bodyReps[level];
    if (afterBirth) return afterBirthReps;
    // The higher half does not fit the shortest workouts, so circuits stay at the beginner's repetitions.
    if (senior || gentle) return isCircuit(stage) ? doses.beginner.reps : gentleReps;
    if (goal === 'strength' && level !== 'beginner') return isCircuit(stage) ? circuitStrengthReps : weight.reps;
    return perSide ? perSideReps : weight.reps;
  }
}

/** Work and rest for all sets, counted at the middle of the range. */
export function secondsFor(item: Pick<ProgramItem, 'sets' | 'amount' | 'unit' | 'perSide' | 'loaded' | 'rest'>): number {
  const middle = item.amount.reduce((sum, n) => sum + n, 0) / item.amount.length;
  const each = item.unit === 'seconds' ? 1 : item.loaded ? SECONDS_PER_LOADED_REP : SECONDS_PER_REP;
  return item.sets * (middle * each * (item.perSide ? 2 : 1) + item.rest);
}

/** The whole workout in minutes, with warm-up and cool-down. */
export function workoutMinutes({ warmUp, coolDown, items }: ProgramWorkout): number {
  return Math.round(warmUp + coolDown + items.reduce((sum, item) => sum + secondsFor(item), 0) / 60);
}

/** The amount for one set, such as "8–10" or "30 s". */
export function amountText({ amount, unit }: ProgramItem): string {
  return `${amount.join('–')}${unit === 'seconds' ? '\u00a0s' : ''}`;
}

/** About 100 steps a minute is a moderate pace for most adults. Ten seconds of counting are enough to check it. */
export const walkingPace = () => `${t('Ritmi i mirë i ecjes është rreth 100 hapa në minutë. Numëroji 10 sekonda: duhet të dalin rreth 17.')} ${t('Nis me hap të lehtë, shpejto pak nga pak dhe në fund ngadalëso.')} ${t('Ecjen mund ta ndash në disa pjesë gjatë ditës.')}`;

/** What a member with this height and weight should do besides the program. */
export function cardioAdvice({ goal, week, afterBirth, easy }: Pick<Stage, 'goal' | 'week' | 'afterBirth' | 'easy'>, { height_cm, weight_kg }: Pick<Profile, 'height_cm' | 'weight_kg'>): string {
  const lowImpact = afterBirth || easy || (height_cm !== null && weight_kg !== null && weight_kg / (height_cm / 100) ** 2 >= LOW_IMPACT_BMI);
  const effort = `${lowImpact ? t('Lëviz aq sa mund të flasësh, por jo të këndosh, dhe pa kërcime.') : t('Lëviz aq sa mund të flasësh, por jo të këndosh.')} ${walkingPace()}`;
  if (afterBirth) return t('Ec lehtë pothuajse çdo ditë dhe bëj ushtrime për dyshemenë e legenit. Shto pak nga pak, deri në {afterBirth} minuta në javë, të ndara në 4 ditë ose më shumë. {effort}', { afterBirth: cardio.afterBirth, effort: t('Lëviz aq sa mund të flasësh, por jo të këndosh, dhe pa kërcime.') });
  if (goal !== 'weight') return t('Për shëndetin, synimi është {goal} minuta ecje ose çiklizëm në javë, në ditët pa stërvitje. {effort}', { goal: cardio.goal, effort });
  const minutes = Math.min(cardio.goal, cardio.start + cardio.more * (week - 1));
  const later = minutes < cardio.goal ? t('Çdo javë shto {more} minuta, deri në {goal}.', { more: cardio.more, goal: cardio.goal }) : t('Kur të bëhet e lehtë, shto deri në 200 ose 300 minuta.');
  return t('Këtë javë ec {minutes} minuta gjithsej, në ditët pa stërvitje. {later} {effort}', { minutes, later, effort });
}
