import type { Profile, ProgramEdit, SavedHealth } from '../account/options';
import { bodyAreas } from '../data/bodyAreas';
import { MIN_EXERCISES, bigMuscles, programExercises, type ProgramExerciseId, type Slot } from '../data/fitnessProgram';
import { isCardio } from '../data/ownExtras';
import { nameToSave } from '../data/plans';
import { doseOf } from '../data/splits';
import { FLOOR, floorChoices } from './aerobics';
import { mayAdd, meantFor, missingEquipment, ownExercise, ownLibrary, suggestedDose } from './ownProgram';
import { earned, secondsFor, stageOf, swapChoices, withDose, type ProgramItem, type Stage } from './program';
import type { Training } from './progress';
import { setsPerMuscle } from './volume';
import { floorExercise, introOf, isHiit, weekExercise, type WeekExercise, type WeekWorkout } from './week';

// The member's own changes to the program of the site. The program is built first, as for everyone, and the changes come on top.
// So new variations, harder versions, easier weeks and the rules for pain go on, also for the exercises the member chose.

export type Member = [profile: Profile, health: SavedHealth | null, training: Training];

/** A workout with more exercises than this gets too long. */
export const MOST_EXERCISES = 8;

/** Classes have their own order. Only the floor exercises of an aerobics class can be replaced. */
export const isClass = (workout: WeekWorkout) => isHiit(workout) || workout.exercises.some((e) => e.plan.id === 'aerobics');
/** What the edits call a workout, the same in both languages. */
const keyOf = (workout: WeekWorkout) => (isClass(workout) ? FLOOR : nameToSave(workout.name));

const inCircuit = (workout: WeekWorkout, { plan }: WeekExercise) => workout.circuit || plan.circuit !== undefined;

/** The member's answers as this part of this workout uses them. */
const answersFor = (profile: Profile, workout: WeekWorkout, { plan }: WeekExercise) => ({ ...profile, goal: doseOf(workout.name) ?? profile.goal, ...(plan.circuit && { round: true as const }) });

/** Puts another exercise in the place of `old`, with the same sets and in the same round. */
function inPlaceOf(old: WeekExercise, item: ProgramItem, workout: WeekWorkout): WeekExercise {
  const next = { ...weekExercise(item, inCircuit(workout, old)), spot: old.spot };
  const { circuit, sets, rest } = old.plan;
  return circuit ? { ...next, plan: { ...next.plan, circuit, sets, rest } } : next;
}

/** Other exercises for the same movement, by the rules of the site for level, place, age and pain. */
export function replacements(old: WeekExercise, workout: WeekWorkout, [profile, health, training]: Member): WeekExercise[] {
  const { sets } = old;
  const { id, slot, rest } = old.plan;
  if (!slot || !Array.isArray(old.spot)) return [];
  if (isClass(workout)) {
    return floorChoices({ slot, sets, rest }, workout.exercises.map((e) => e.plan.id), stageOf(profile, health, training)).map((item) => ({ ...floorExercise(item), spot: old.spot }));
  }
  return swapChoices({ id: id as ProgramExerciseId, slot, sets }, workout.exercises.map((e) => e.plan.id), answersFor(profile, workout, old), health, training).map((item) => inPlaceOf(old, item, workout));
}

/** A round and a whole workout both need at least three exercises. */
export const mayRemove = (workout: WeekWorkout, e: WeekExercise) =>
  !isClass(workout) && workout.exercises.length > MIN_EXERCISES && (!e.plan.circuit || workout.exercises.filter((o) => o.plan.circuit).length > MIN_EXERCISES);

/** What the member can add for a part of the body, by its id. */
export function additions(area: string, workout: WeekWorkout, member: Member): WeekExercise[] {
  const [profile, health, training] = member;
  const stage = stageOf(profile, health, training);
  const { muscles } = bodyAreas.find((a) => a.id === area)!;
  const has = workout.exercises.map((e) => e.plan.id);
  return ownLibrary
    .filter((e) => !has.includes(e.id) && e.main.some((m) => muscles.includes(m)) && canAdd(e.id, stage, health) && !meantFor(e.id, stage))
    // Who has earned a harder version finds only that one.
    .map((e) => added(e.id, workout, stage)).filter((e, i, all) => all.findIndex((o) => o.plan.id === e.plan.id) === i);
}

const canAdd = (id: string, stage: Stage, health: SavedHealth | null) => mayAdd(id, stage, health) && !missingEquipment(id, stage);

function added(id: string, workout: WeekWorkout, stage: Stage): WeekExercise {
  const free = (other: string) => !workout.exercises.some((e) => e.plan.id === other);
  // The slot makes no difference to these.
  const dose = suggestedDose(id in programExercises ? earned({ id: id as ProgramExerciseId, slot: 'hold' }, stage, free) : id, stage);
  const less = stage.easierWeek || stage.tired ? 1 : 0;
  const e: WeekExercise = { ...ownExercise({ ...dose, sets: Math.max(1, dose.sets - less) }), spot: { added: id } };
  const last = workout.exercises.at(-1)!;
  if (!inCircuit(workout, last) || isCardio(id)) return e;
  // It joins the round.
  const { sets, rest, circuit } = last.plan;
  return { ...e, sets: last.sets, detail: undefined, dose: e.plan.target, plan: { ...e.plan, sets, rest, ...(circuit && { circuit }) } };
}

/** Each exercise with its place in the program, so a change finds it again. */
function withSpots(workout: WeekWorkout): WeekWorkout {
  const count = new Map<Slot, number>();
  return {
    ...workout,
    exercises: workout.exercises.map((e) => {
      const { slot } = e.plan;
      if (!slot) return e;
      const nth = count.get(slot) ?? 0;
      count.set(slot, nth + 1);
      return { ...e, spot: [slot, nth] };
    }),
  };
}

/** The week of the site with the member's changes. A change that no longer suits the member is left out. */
export const withEdits = (week: WeekWorkout[], member: Member): WeekWorkout[] => week.map((workout) => editWorkout(workout, member));

function editWorkout(original: WeekWorkout, member: Member): WeekWorkout {
  // The floor part of a class already has them, because the class itself is played from it.
  if (!original.exercises.length || isClass(original)) return original;
  const [profile, health, training] = member;
  const key = keyOf(original);
  const edits = profile.program_edits.filter((e) => e.workout === key);
  let workout = withSpots(original);
  if (!edits.length) return workout;

  for (const edit of edits) {
    if (!('at' in edit)) continue;
    const old = workout.exercises.find(({ spot }) => Array.isArray(spot) && spot.join() === edit.at.join());
    if (!old) continue;
    if (edit.to === null) {
      if (mayRemove(workout, old)) workout = { ...workout, exercises: workout.exercises.filter((e) => e !== old) };
      continue;
    }
    const choices = replacements(old, workout, member);
    const chosen = choices.find((c) => c.plan.id === edit.to)
      // When that one no longer suits or is already in the workout, the member still doesn't get back what they didn't want.
      ?? (old.plan.id === edit.from ? choices[0] : undefined);
    if (chosen) workout = { ...workout, exercises: workout.exercises.map((e) => (e === old ? harderIfEarned(chosen) : e)) };
  }
  const stage = stageOf(profile, health, training);
  for (const edit of edits) {
    if (!('add' in edit) || workout.exercises.length >= MOST_EXERCISES || !canAdd(edit.add, stage, health) || workout.exercises.some((e) => e.plan.id === edit.add)) continue;
    workout = { ...workout, exercises: [...workout.exercises, added(edit.add, workout, stage)] };
  }
  return withTime(workout, original);

  /** The same steps up as for the exercises of the site. */
  function harderIfEarned(chosen: WeekExercise): WeekExercise {
    const stage = stageOf(answersFor(profile, workout, chosen), health, training);
    const { id, slot } = chosen.plan;
    const pick = { id: id as ProgramExerciseId, slot: slot! };
    const harder = earned(pick, stage, (other) => !workout.exercises.some((e) => e.plan.id === other));
    return harder === id ? chosen : inPlaceOf(chosen, withDose({ id: harder, slot: slot! }, chosen.sets, stage), workout);
  }
}

const secondsOf = ({ plan }: WeekExercise): number => {
  if (isCardio(plan.id)) return plan.preset.seconds!;
  const amount = plan.range ?? [plan.preset.seconds ?? plan.preset.reps!] as const;
  return secondsFor({ ...plan, amount, unit: plan.kind === 'time' ? 'seconds' : 'reps', loaded: plan.kind === 'weight' && !plan.optionalWeight });
};
const secondsIn = ({ exercises }: WeekWorkout) => exercises.reduce((sum, e) => sum + secondsOf(e), 0);

/** The minutes after the changes, also where the workout says how long it takes. Minutes for a timed round stay the same. */
function withTime(workout: WeekWorkout, original: WeekWorkout): WeekWorkout {
  if (!workout.time || workout.timed) return workout;
  const time = { ...workout.time, minutes: Math.round(workout.time.minutes + (secondsIn(workout) - secondsIn(original)) / 60) };
  return { ...workout, time, intro: [introOf(time), ...workout.intro.slice(1)] };
}

/** Replaces or takes out an exercise of the program. What the member added is only taken out. */
export function changeSpot(edits: ProgramEdit[], workout: WeekWorkout, { spot, plan }: WeekExercise, to: string | null): ProgramEdit[] {
  const key = keyOf(workout);
  if (!spot) return edits;
  if (!Array.isArray(spot)) return edits.filter((e) => !('add' in e) || e.workout !== key || e.add !== spot.added);
  const isHere = (e: ProgramEdit) => 'at' in e && e.workout === key && e.at.join() === spot.join();
  const before = edits.find(isHere);
  const from = before && 'from' in before ? before.from : plan.id;
  const others = edits.filter((e) => !isHere(e));
  return to === from ? others : [...others, { workout: key, at: spot, from, to }];
}

export const addTo = (edits: ProgramEdit[], workout: WeekWorkout, id: string): ProgramEdit[] => [...edits, { workout: keyOf(workout), add: id }];

/** Big muscles that work in one week and not in the other. */
export function lostMuscles(before: WeekWorkout[], now: WeekWorkout[]) {
  const [a, b] = [before, now].map((week) => setsPerMuscle(week.flatMap((w) => w.exercises)));
  return bigMuscles.filter((m) => a[m] && !b[m]);
}
