import { hasFitnessProgram, type Profile, type SavedHealth } from '../account/options';
import { nameToSave } from '../data/plans';
import type { SplitId } from '../data/splits';
import { buildAerobicsProgram } from './aerobics';
import { buildFunctionalProgram } from './functional';
import { buildHiitProgram } from './hiit';
import { isHeld, mayAdd, suggestedDose, type OwnDay, type OwnExercise } from './ownProgram';
import { buildFitnessProgram, stageOf } from './program';
import { isClass, withEdits } from './programEdits';
import type { Training } from './progress';
import { trainingDaysOf } from './trainingDays';
import { aerobicsWeek, fitnessWeek, functionalWeek, hiitWeek, mayTrain, sampleWeek, type WeekWorkout } from './week';

export type SiteWeek =
  | { status: 'ready'; /** One for each training day. */ workouts: WeekWorkout[]; /** Only for Fitnes. */ split: SplitId | null; /** Whether the member can choose jumps. */ canJump: boolean }
  | { status: 'doctor' | 'pregnancy' | 'pain' };

/** The member's week in the program of the site, with their changes. Null for sports without a program. */
export function siteWeek(profile: Profile, health: SavedHealth | null, training: Training): SiteWeek | null {
  const { sport, jumps, days_per_week } = profile;
  const ready = (workouts: WeekWorkout[], canJump: boolean, split: SplitId | null = null): SiteWeek =>
    ({ status: 'ready', workouts: withEdits(workouts, [profile, health, training]), split, canJump });
  if (hasFitnessProgram(sport)) {
    const program = buildFitnessProgram(profile, health, training);
    return program.status === 'ready' ? ready(fitnessWeek(program.workouts, days_per_week), false, program.split) : program;
  }
  if (sport === 'aerobics') {
    const program = buildAerobicsProgram(profile, health, training);
    return program.status === 'ready' ? ready(aerobicsWeek((jumps && program.hiLo) || program.class, days_per_week), program.hiLo !== null) : program;
  }
  if (sport === 'hiit') {
    const program = buildHiitProgram(profile, health, training);
    return program.status === 'ready' ? ready(hiitWeek((jumps && program.jumps) || program.class, program.strength, trainingDaysOf(profile)), program.jumps !== null) : program;
  }
  if (sport === 'crossfit') {
    const program = buildFunctionalProgram(profile, health, training);
    return program.status === 'ready' ? ready(functionalWeek((jumps && program.jumps) || program.workouts, days_per_week), program.jumps !== null) : program;
  }
  return null;
}

/** The strength workouts of the member's current week, to start an own program from. Classes and walks can't be copied. */
export function copyOfWeek(profile: Profile, health: SavedHealth | null, training: Training): OwnDay[] {
  const days = trainingDaysOf(profile);
  const stage = stageOf(profile, health, training);
  const program = siteWeek(profile, health, training);
  const approved = program !== null;
  const week = !program ? sampleWeek(profile.place, profile.days_per_week) : program.status === 'ready' ? program.workouts : [];
  if (!approved && !mayTrain(health)) return [];
  // An easier week has one set less only for now.
  const less = stage.easierWeek || stage.tired ? 1 : 0;
  return week.flatMap((workout, i): OwnDay[] => {
    if (isClass(workout)) return [];
    const exercises = workout.exercises.filter((e) => mayAdd(e.plan.id, stage, health)).map(({ plan, sets }): OwnExercise => {
      const suggested = suggestedDose(plan.id, stage);
      if (!approved) return suggested;
      return {
        id: plan.id, sets: sets + less,
        amount: plan.range ?? (isHeld(plan.id) ? [plan.preset.seconds!] : suggested.amount),
        // Circuits have a short rest because the exercises take turns. Here every exercise is done to the end first.
        rest: workout.circuit || plan.circuit ? suggested.rest : plan.rest,
      };
    });
    return exercises.length ? [{ day: days[i], name: nameToSave(workout.name), exercises }] : [];
  });
}
