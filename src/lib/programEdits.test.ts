import { describe, expect, it } from 'vitest';
import type { Profile, ProgramEdit, SavedHealth, Sport } from '../account/options';
import { bodyAreas } from '../data/bodyAreas';
import { harderVersion, programExercises, type ProgramExercise, type ProgramExerciseId } from '../data/fitnessProgram';
import { buildAerobicsProgram, timeline } from './aerobics';
import { MOST_EXERCISES, addTo, additions, changeSpot, isClass, lostMuscles, mayRemove, replacements, type Member } from './programEdits';
import { copyOfWeek, siteWeek } from './siteWeek';
import type { SavedWorkout } from './training';
import type { WeekWorkout } from './week';

const training = { today: '2026-12-26', workouts: [] as SavedWorkout[] };
const arta: Profile = {
  member_number: 7, first_name: 'Arta', avatar: null, sex: 'f', birth_year: 1995, height_cm: null, weight_kg: null, sport: 'fitness', goal: 'muscle', target_date: null, target_weight_kg: null, level: 'middle',
  trained_lately: true, program_from: '2026-12-01', place: 'gym', equipment: [], days_per_week: 3, training_days: null, split: null, minutes: 45, jumps: false, program_edits: [], push_start: null,
};
const health = (change: Partial<SavedHealth> = {}): SavedHealth => ({
  heart_condition: false, chest_pain: false, dizziness: false, joint_problem: false, heart_medicine: false, pregnancy: false, recent_birth: false, other_reason: false,
  questions_version: 2, sore_areas: [], needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, ...change,
});
const week = (profile: Profile, answers = health(), now = training): WeekWorkout[] => {
  const made = siteWeek(profile, answers, now);
  if (made?.status !== 'ready') throw new Error(made?.status);
  return made.workouts;
};
const ids = ({ exercises }: WeekWorkout) => exercises.map((e) => e.plan.id);
const member = (profile: Profile): Member => [profile, health(), training];
const sports: Sport[] = ['fitness', 'hiit', 'crossfit', 'aerobics'];
const everyone = sports.flatMap((sport) => ([10, 20, 45] as const).flatMap((minutes) => (['home', 'gym'] as const).flatMap((place) =>
  (['beginner', 'advanced'] as const).map((level): Profile => ({ ...arta, sport, minutes, place, level })))));

describe('changes to the program of the site', () => {
  it('replaces only the chosen exercise, with the same sets, wherever the workout comes', () => {
    let replaced = 0;
    for (const profile of everyone) {
      const before = week(profile);
      for (const workout of before) for (const e of workout.exercises) for (const other of replacements(e, workout, member(profile)).slice(0, 2)) {
        const after = week({ ...profile, program_edits: changeSpot([], workout, e, other.plan.id) });
        before.forEach((w, day) => {
          const same = w.name === workout.name;
          expect(ids(after[day]), `${profile.sport} ${workout.name}`).toEqual(ids(w).map((id, i) => (same && i === workout.exercises.indexOf(e) ? other.plan.id : id)));
          expect(after[day].exercises.map((x) => x.sets)).toEqual(w.exercises.map((x) => x.sets));
          expect(after[day].exercises.map((x) => x.plan.circuit)).toEqual(w.exercises.map((x) => x.plan.circuit));
        });
        replaced++;
      }
    }
    expect(replaced).toBeGreaterThan(300);
  });

  it('takes out and adds, and keeps at least three exercises', () => {
    for (const profile of everyone) {
      for (const workout of week(profile)) {
        if (isClass(workout) || !workout.exercises.length) continue;
        let edits: ProgramEdit[] = [];
        const now = () => week({ ...profile, program_edits: edits }).find((w) => w.name === workout.name)!;
        for (let e; (e = now().exercises.find((x) => mayRemove(now(), x)));) {
          const count = now().exercises.length;
          edits = changeSpot(edits, now(), e, null);
          expect(now().exercises).toHaveLength(count - 1);
        }
        expect(now().exercises.length).toBeGreaterThanOrEqual(3);
        expect(now().time!.minutes).toBeLessThanOrEqual(workout.time!.minutes);
        const [plus] = additions('abs', now(), member({ ...profile, program_edits: edits }));
        edits = addTo(edits, now(), plus.plan.id);
        const added = now().exercises.at(-1)!;
        expect(added).toMatchObject({ spot: { added: plus.plan.id }, plan: { id: plus.plan.id } });
        edits = changeSpot(edits, now(), added, null);
        expect(ids(now())).not.toContain(plus.plan.id);
      }
    }
  });

  it('offers only safe exercises, never twice, and stops at the longest workout', () => {
    const sore = health({ sore_areas: ['knees'] });
    let edits: ProgramEdit[] = [];
    const [first] = week(arta, sore);
    for (const area of bodyAreas) for (const e of additions(area.id, first, [arta, sore, training])) {
      expect((programExercises[e.plan.id as ProgramExerciseId] as ProgramExercise | undefined)?.avoid ?? []).not.toContain('knees');
      edits = addTo(edits, first, e.plan.id);
    }
    const full = ids(week({ ...arta, program_edits: edits }, sore)[0]);
    expect(full).toHaveLength(MOST_EXERCISES);
    expect(new Set(full).size).toBe(MOST_EXERCISES);
  });

  it('goes back to the exercise of the site without leaving anything behind', () => {
    const [workout] = week(arta);
    const [e] = workout.exercises;
    const edits = changeSpot([], workout, e, replacements(e, workout, member(arta))[0].plan.id);
    const now = week({ ...arta, program_edits: edits })[0];
    expect(changeSpot(edits, now, now.exercises[0], e.plan.id)).toEqual([]);
  });

  it('leaves out what no longer suits the member, but does not bring back what they did not want', () => {
    const [workout] = week(arta);
    const at = workout.exercises.findIndex((e) => replacements(e, workout, member(arta)).length > 1);
    const old = workout.exercises[at];
    const edits: ProgramEdit[] = [...changeSpot([], workout, old, 'noSuchExercise'), ...addTo([], workout, 'noSuchExercise')];
    const now = week({ ...arta, program_edits: edits })[0];
    expect(now.exercises).toHaveLength(workout.exercises.length);
    expect(now.exercises[at].plan.id).not.toBe(old.plan.id);
    for (const { exercises } of week({ ...arta, program_edits: edits }, health({ sore_areas: ['knees'] }))) for (const e of exercises)
      expect((programExercises[e.plan.id as ProgramExerciseId] as ProgramExercise).avoid).not.toContain('knees');
  });

  it('moves a chosen exercise up to its harder version like any other', () => {
    const profile: Profile = { ...arta, place: 'home', equipment: [], goal: 'fitness', level: 'beginner' };
    let checked = 0;
    for (const workout of week(profile)) for (const e of workout.exercises) for (const other of replacements(e, workout, member(profile))) {
      const id = other.plan.id as ProgramExerciseId;
      const top = other.plan.range?.[1] ?? other.plan.preset.seconds!;
      if (!harderVersion[id] || ids(workout).includes(harderVersion[id])) continue;
      const done = (performed_on: string): SavedWorkout => ({
        id: performed_on, name: workout.name, performed_on, minutes: 30, feeling: null,
        exercises: [{ id, name: other.name, kind: other.plan.kind, sets: Array(other.sets).fill(other.plan.range ? { reps: top } : { seconds: top }) }] as unknown as SavedWorkout['exercises'],
      });
      const now = { today: '2026-12-26', workouts: [done('2026-12-24'), done('2026-12-22'), done('2026-12-20')] };
      const changed = week({ ...profile, program_edits: changeSpot([], workout, e, id) }, health(), now).find((w) => w.name === workout.name)!;
      if (ids(changed).includes(harderVersion[id]!)) checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('plays the aerobics class with the chosen floor exercise, in about the same time', () => {
    const profile: Profile = { ...arta, sport: 'aerobics' };
    const [workout] = week(profile);
    const floor = workout.exercises.find((e) => e.spot)!;
    expect(mayRemove(workout, floor)).toBe(false);
    for (const other of replacements(floor, workout, member(profile))) {
      const program = buildAerobicsProgram({ ...profile, program_edits: changeSpot([], workout, floor, other.plan.id) }, health(), training);
      if (program.status !== 'ready') throw new Error(program.status);
      expect(program.class.floor.map((item) => item.id)).toContain(other.plan.id);
      const minutes = timeline(program.class).reduce((sum, s) => sum + s.seconds, 0) / 60;
      expect(Math.abs(minutes - program.class.minutes)).toBeLessThan(1.5);
    }
  });

  it('gives jumps only to members who may have them', () => {
    const jumping: Profile = { ...arta, sport: 'hiit', level: 'advanced', jumps: true };
    expect(week(jumping).some((w) => /kërcime/.test(w.name))).toBe(true);
    expect(week(jumping, health({ sore_areas: ['ankles'] })).some((w) => /kërcime/.test(w.name))).toBe(false);
  });

  it('starts an own program from the changed week, and knows the muscles left without work', () => {
    const [workout] = week(arta);
    const e = workout.exercises.find((x) => mayRemove(workout, x))!;
    const profile = { ...arta, program_edits: changeSpot([], workout, e, null) };
    expect(copyOfWeek(profile, health(), training)[0].exercises.map((x) => x.id)).toEqual(ids(week(profile)[0]));
    const noLegs = week(arta).map((w) => ({ ...w, exercises: w.exercises.filter((x) => !x.main.includes('quadriceps') && !x.helping.includes('quadriceps')) }));
    expect(lostMuscles(week(arta), noLegs)).toContain('quadriceps');
    expect(lostMuscles(week(arta), week(arta))).toEqual([]);
  });
});
