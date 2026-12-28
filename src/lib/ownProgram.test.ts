import { describe, expect, it } from 'vitest';
import type { Profile, SavedHealth, SoreArea } from '../account/options';
import { programExercises, type ProgramExercise } from '../data/fitnessProgram';
import { library } from '../data/library';
import { isCardio, ownExtras } from '../data/ownExtras';
import { readyExtras } from '../data/readyWorkouts';
import { weightChange } from './progress';
import { isFast, isTakenName, mayAdd, meantFor, missingEquipment, moveDay, ownLibrary, ownMinutes, ownName, ownWeek, ownWeekInUse, readOwnDays, suggestedDose, withMinutes, type OwnDay } from './ownProgram';
import { copyOfWeek } from './siteWeek';
import { workedSets } from './weekDone';
import { stageOf } from './program';
import { reviewOwn } from './review';
import { isClass, newDraft, shownSet, tickSet, toSaved, type SavedWorkout } from './training';

const training = { today: '2026-12-26', workouts: [] };
const arta: Profile = {
  member_number: 7, first_name: 'Arta', avatar: null, sex: 'f', birth_year: 1995, height_cm: null, weight_kg: null, sport: 'fitness', goal: 'muscle', target_date: null, target_weight_kg: null, level: 'middle',
  trained_lately: true, program_from: '2026-12-01', place: 'gym', equipment: [], days_per_week: 3, training_days: null, split: null, minutes: 45, jumps: false, program_edits: [], push_start: null,
};
const health = (change: Partial<SavedHealth> = {}): SavedHealth => ({
  heart_condition: false, chest_pain: false, dizziness: false, joint_problem: false, heart_medicine: false, pregnancy: false, recent_birth: false, other_reason: false,
  questions_version: 2, sore_areas: [], needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, ...change,
});
const stage = (profile = arta, answers = health()) => stageOf(profile, answers, training);
const allowed = (answers: SavedHealth, profile = arta) => ownLibrary.filter((e) => mayAdd(e.id, stage(profile, answers), answers)).map((e) => e.id);
const legs: OwnDay = { day: 0, name: '', exercises: [{ id: 'gobletSquat', sets: 4, amount: [8, 10], rest: 90 }, { id: 'plank', sets: 3, amount: [30], rest: 45 }] };

describe('own program', () => {
  it('offers every exercise with an approved dose to a healthy member, and each has a usable dose', () => {
    expect(allowed(health())).toHaveLength(ownLibrary.length);
    for (const { id } of ownLibrary) for (const level of ['beginner', 'middle', 'advanced'] as const) for (const birth_year of [1995, 1955]) {
      const dose = suggestedDose(id, stage({ ...arta, level, birth_year, minutes: 10 }));
      const [workout] = ownWeek({ days: [{ day: 0, name: '', exercises: [dose] }] }, stage(), health()).workouts;
      expect(workout.exercises[0].dose, id).toMatch(isCardio(id) ? /^10\u00a0min$/ : /^\d+ × \d+(–\d+)?(\u00a0s)?$/);
      if (!isCardio(id)) expect(dose.rest, id).toBeGreaterThanOrEqual(45);
    }
  });

  it('has the whole library, each exercise from one table only', () => {
    expect(ownLibrary).toHaveLength(library.length);
    const known = new Set(library.map((e) => e.id));
    for (const id of Object.keys(ownExtras)) {
      expect(known, id).toContain(id);
      expect(id in programExercises || id in readyExtras, id).toBe(false);
    }
    expect(Object.keys(ownExtras)).toHaveLength(104 + 31);
  });

  it('plans cardio in minutes, which color the body but are not sets', () => {
    const walk = withMinutes(suggestedDose('treadmillWalk', stage()), 20);
    const { workouts: [workout] } = ownWeek({ days: [{ day: 0, name: '', exercises: [walk] }] }, stage(), health());
    expect(workout.name).toBe('Kardio');
    expect(ownMinutes([walk]) - ownMinutes([])).toBe(20);
    expect(workout.exercises[0]).toMatchObject({ dose: '20\u00a0min', detail: '', sets: 0, plan: { kind: 'clock', sets: 1, rest: 0, preset: { seconds: 1200 } } });
    const draft = newDraft({ name: workout.name, circuit: false, plans: [workout.exercises[0].plan] }, '2026-12-28');
    const done = { ...draft, exercises: draft.exercises.map((e) => tickSet(e, 0, shownSet(e, 0))) };
    const saved = toSaved(done, 30);
    expect(saved.exercises[0].sets).toEqual([{ seconds: 1200 }]);
    // Not a class of the site, whose feelings change the next class.
    expect(isClass(saved)).toBe(false);
    expect(workedSets(saved.exercises[0])).toMatchObject([{ sets: 0, main: ['quadriceps', 'gluteal'] }]);
    expect(allowed(health({ sore_areas: ['knees'] }))).not.toContain('stairClimber');
  });

  it('suggests doses for the exercises that only members choose, which the review agrees with', () => {
    for (const goal of ['fitness', 'weight', 'strength', 'muscle'] as const) {
      const now = stage({ ...arta, goal, level: 'advanced' });
      for (const id of Object.keys(ownExtras)) {
        const remarks = reviewOwn([{ day: 0, name: '', exercises: [suggestedDose(id, now)] }], now, health());
        expect(remarks.filter((r) => ['level', 'dose', 'time'].includes(r.check)), `${goal} ${id}`).toEqual([]);
      }
    }
    expect(suggestedDose('snatch', stage())).toMatchObject({ amount: [3, 5], rest: 120 });
    expect(suggestedDose('weightedDip', stage())).toMatchObject({ amount: [5, 8] });
    expect(suggestedDose('mountainClimber', stage())).toMatchObject({ amount: [30], rest: 45 });
    expect(isFast('jumpSquat') && !isFast('pistolSquat')).toBe(true);
    expect(meantFor('snatch', stage())).toBe('advanced');
  });

  it('knows what is needed at home and who should not see an exercise', () => {
    const home = stage({ ...arta, place: 'home', equipment: ['dumbbells'] });
    expect(missingEquipment('dumbbellSideBend', home)).toBeNull();
    expect(missingEquipment('crunch', home)).toBeNull();
    expect(missingEquipment('snatch', home)).toBe('Shtangë');
    const mayNot = (id: string, profile = arta, answers = health()) => !mayAdd(id, stage(profile, answers), answers);
    expect(mayNot('jumpSquat', { ...arta, birth_year: 1950 })).toBe(true);
    expect(mayNot('crunch', { ...arta, birth_year: 1950 })).toBe(false);
    expect(mayNot('crunch', arta, health({ recent_birth: true, doctor_agreed: true, doctor_agreed_on: '2026-12-20' }))).toBe(true);
    expect(mayNot('incline', arta, health({ sore_areas: ['wrists'] }))).toBe(true);
  });

  it('leaves out what loads a painful area, and what is not for after a birth or from 65', () => {
    const areas: SoreArea[] = ['knees', 'back', 'shoulders'];
    for (const area of areas) for (const id of allowed(health({ sore_areas: [area] }))) expect(((programExercises as Record<string, ProgramExercise>)[id] ?? ownExtras[id]).avoid, id).not.toContain(area);
    expect(allowed(health({ recent_birth: true, needs_doctor: true, doctor_agreed: true, doctor_agreed_on: '2026-12-20' }))).not.toContain('barbellSquat');
    expect(allowed(health(), { ...arta, birth_year: 1950 }).length).toBeLessThan(ownLibrary.length);
  });

  it('hides an exercise after new pain, and drops a day that has nothing left', () => {
    const days = [legs, { day: 3, name: 'Gjunjë', exercises: [legs.exercises[0]] }];
    const answers = health({ sore_areas: ['knees'] });
    const week = ownWeek({ days }, stage(arta, answers), answers);
    expect(week.days).toEqual([0]);
    expect(week.leftOut).toBe(2);
    expect(week.workouts[0].exercises.map((e) => e.plan.id)).toEqual(['plank']);
  });

  it('is only used while it is chosen, and never without the doctor', () => {
    const own = { id: '1', name: '', folder: '', days: [legs], plan: null, started_on: null, in_use: true, maxes: {} };
    expect(ownWeekInUse(own, arta, health(), training)?.days).toEqual([0]);
    expect(ownWeekInUse({ ...own, in_use: false }, arta, health(), training)).toBeNull();
    expect(ownWeekInUse(own, arta, health({ pregnancy: true }), training)).toBeNull();
    expect(ownWeekInUse(own, arta, health({ needs_doctor: true }), training)).toBeNull();
  });

  it('copies the strength workouts of each sport on their own days', () => {
    const copy = copyOfWeek(arta, health(), training);
    expect(copy.map((d) => d.day)).toEqual([0, 2, 4]);
    expect(copy.every((d) => d.exercises.length >= 3)).toBe(true);
    expect(copyOfWeek({ ...arta, sport: 'aerobics' }, health(), training)).toEqual([]);
    expect(copyOfWeek({ ...arta, sport: 'hiit' }, health(), training).length).toBeLessThan(3);
    expect(copyOfWeek({ ...arta, sport: 'crossfit' }, health(), training)).toHaveLength(3);
    expect(copyOfWeek({ ...arta, sport: 'swimming', place: 'swim' }, health(), training)).toHaveLength(2);
    // Short workouts are circuits, which are copied with a full rest.
    for (const d of copyOfWeek({ ...arta, minutes: 10 }, health(), training)) for (const e of d.exercises) expect(e.rest).toBeGreaterThanOrEqual(45);
  });

  it('names a workout after what it trains, until the member names it', () => {
    expect(ownName(legs)).toBe('Vithet dhe këmbët');
    expect(ownName({ ...legs, name: 'E hëna ime' })).toBe('E hëna ime');
    expect(isTakenName('Stërvitje udhëtimi')).toBe(true);
    expect(isTakenName('Këmbë')).toBe(false);
  });

  it('moves a workout, and changes places with the one on that day', () => {
    const other = { ...legs, day: 2 };
    expect(moveDay([legs, other], 0, 5).map((d) => d.day)).toEqual([5, 2]);
    expect(moveDay([legs, other], 0, 2).map((d) => d.day)).toEqual([2, 0]);
  });

  it('drops exercises that the site no longer has', () => {
    expect(readOwnDays([{ ...legs, exercises: [...legs.exercises, { id: 'gone', sets: 3, amount: [8, 10], rest: 60 }] }])).toEqual([legs]);
    expect(readOwnDays(null)).toEqual([]);
  });

  it('suggests more weight after two workouts with the highest number in every set', () => {
    const [workout] = ownWeek({ days: [legs] }, stage(), health()).workouts;
    const plans = workout.exercises.map((e) => e.plan);
    const done = (date: string): SavedWorkout => {
      const draft = newDraft({ ...workout, plans }, date);
      draft.exercises[0].sets = draft.exercises[0].sets.map(() => ({ kg: '12', reps: '10', done: true }));
      return toSaved(draft, 30);
    };
    expect(plans[0]).toMatchObject({ sets: 4, range: [8, 10], target: '8–10', own: true });
    expect(plans[1]).toMatchObject({ kind: 'time', preset: { seconds: 30 }, target: '30\u00a0s' });
    expect(weightChange({ today: '2026-12-26', workouts: [done('2026-12-24'), done('2026-12-21')] }, 'gobletSquat', plans[0].range!)).toMatchObject({ kg: 12, change: 'up' });
  });
});
