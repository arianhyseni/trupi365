import { describe, expect, it } from 'vitest';
import { equipmentOptions, goals, levels, minuteOptions, soreAreas, type Equipment, type SoreArea } from '../account/options';
import { exerciseMinutes, programExercises, type ProgramExercise } from '../data/fitnessProgram';
import { dayOptions, workoutName, type DaysPerWeek } from '../data/plans';
import { doseOf, splitOf, splits, strengthDays, suggestions, type SplitId } from '../data/splits';
import { buildFitnessProgram, secondsFor, splitChoices } from './program';
import type { Training } from './progress';
import type { SavedWorkout } from './training';
import { comparable } from './travel';
import { setsPerMuscle } from './volume';
import { fitnessWeek } from './week';

type Member = Parameters<typeof buildFitnessProgram>[0];
const training: Training = { today: '2026-12-25', workouts: [] };
const well = (sore_areas: SoreArea[] = []) => ({ needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, pregnancy: false, recent_birth: false, sore_areas });
const strong: Member = { member_number: 0, birth_year: 1995, trained_lately: true, program_from: '2026-12-01', goal: 'muscle', level: 'advanced', place: 'gym', equipment: [], days_per_week: 4, minutes: 45 };
const all = Object.keys(splits) as SplitId[];
const daysOf = (id: SplitId) => Object.keys(splitOf(id).weeks).map(Number) as DaysPerWeek[];
const ready = (profile: Member, sore: SoreArea[] = [], at = training) => {
  const program = buildFitnessProgram(profile, well(sore), at);
  if (program.status !== 'ready') throw new Error(program.status);
  return program;
};

/** Every split that each kind of member can choose. */
function* everyChoice(): Generator<{ profile: Member; sore: SoreArea[] }> {
  let n = 0;
  const places: [Member['place'], Equipment[]][] = [['gym', []], ['home', []], ['home', ['dumbbells']], ['home', equipmentOptions.map((o) => o.value)]];
  for (const { value: goal } of goals) for (const { value: level } of levels) for (const [place, equipment] of places)
    for (const { value: days_per_week } of dayOptions) for (const { value: minutes } of minuteOptions) for (const birth_year of [1995, 1955]) {
      n++;
      const profile: Member = { ...strong, member_number: n * 7, birth_year, goal, level, place, equipment, days_per_week, minutes };
      const sore = n % 3 ? [] : [soreAreas[n % soreAreas.length].value];
      // The suggested one comes first. It is in program.test.ts.
      for (const split of splitChoices(profile, well(sore), training).slice(1)) yield { profile: { ...profile, split }, sore };
    }
}

describe('splits', () => {
  it('has the 22 of the list, the week with three full-body workouts, and one for members with pain', () => {
    expect(all).toHaveLength(24);
  });

  it('offers every one of them to an advanced member in the gym', () => {
    for (const id of all.filter((split) => !splitOf(split).hidden)) for (const days_per_week of daysOf(id)) {
      expect(splitChoices({ ...strong, days_per_week }, well(), training), `${id} ${days_per_week}`).toContain(id);
      expect(ready({ ...strong, days_per_week, split: id }).split).toBe(id);
    }
  });

  it('gives full workouts that fit the time, the place and the pain, for everything a member can choose', () => {
    const problems: string[] = [];
    let count = 0;
    for (const { profile, sore } of everyChoice()) {
      count++;
      const { split, workouts } = ready(profile, sore);
      const about = `${split} ${JSON.stringify(profile)} ${sore}`;
      if (split !== profile.split) problems.push(`other split: ${about}`);
      if (workouts.length !== strengthDays(split, profile.days_per_week) || fitnessWeek(workouts, profile.days_per_week).length !== profile.days_per_week) problems.push(`days: ${about}`);
      const has: string[] = profile.place === 'home' ? ['home', ...profile.equipment] : ['gym'];
      for (const w of workouts) {
        if (w.items.length < 3 || new Set(w.items.map((i) => i.id)).size !== w.items.length) problems.push(`exercises: ${w.name} ${about}`);
        if (w.items.reduce((sum, i) => sum + secondsFor(i), 0) / 60 > exerciseMinutes[profile.minutes]) problems.push(`time: ${w.name} ${about}`);
        for (const { id } of w.items) {
          const { avoid, needs }: ProgramExercise = programExercises[id];
          if (avoid.some((a) => sore.includes(a)) || (needs && !needs.some((need) => has.includes(need)))) problems.push(`${id}: ${about}`);
        }
      }
    }
    expect(problems.slice(0, 10)).toEqual([]);
    expect(count).toBeGreaterThan(1000);
  }, 60_000);

  it('keeps beginners and members from 65 at 4 strength days or fewer, without the harder splits', () => {
    for (const { profile } of everyChoice()) if (profile.level === 'beginner' || profile.birth_year === 1955) {
      const id = profile.split as SplitId;
      expect(splitOf(id).from, id).toBeUndefined();
      expect(strengthDays(id, profile.days_per_week)).toBeLessThanOrEqual(4);
    }
  });

  it('keeps the suggested week when the chosen split does not fit any more', () => {
    for (const change of [{ days_per_week: 3 }, { level: 'beginner' }, { place: 'home' }, { minutes: 20 }] as Partial<Member>[]) {
      const profile = { ...strong, ...change };
      expect(ready({ ...profile, split: 'strengthMuscle' })).toEqual(ready(profile));
    }
    expect(ready({ ...strong, split: 'mainLift' }, ['shoulders']).split).not.toBe('mainLift');
    expect(ready({ ...strong, split: 'nothing' })).toEqual(ready(strong));
  });

  it('always has a week for 5 and 6 days, with pain in one place too', () => {
    for (const { value: level } of levels) for (const place of ['gym', 'home'] as const) for (const days_per_week of [5, 6] as const) for (const { value: area } of soreAreas)
      expect(suggestions[days_per_week]).toContain(ready({ ...strong, level, place, days_per_week, minutes: 20 }, [area]).split);
  });

  it('repeats the same workout, and lets the others take turns from week to week', () => {
    const same = ready({ ...strong, days_per_week: 3, split: 'same' }).workouts;
    expect(same[1]).toEqual(same[0]);
    expect(same[2]).toEqual(same[0]);
    const names = (split: SplitId, week: number) => {
      const start: SavedWorkout = { id: '1', name: 'x', performed_on: '2026-12-02', minutes: 30, exercises: [] };
      return ready({ ...strong, days_per_week: 3, split }, [], { today: `2026-12-${String(2 + (week - 1) * 7).padStart(2, '0')}`, workouts: [start] }).workouts.map((w) => w.name);
    };
    expect(names('ab', 1)).toEqual(['Trup i plotë A', 'Trup i plotë B', 'Trup i plotë A']);
    expect(names('ab', 2)).toEqual(['Trup i plotë B', 'Trup i plotë A', 'Trup i plotë B']);
    expect(names('upperLowerTurns', 1)).toEqual(['Këmbë dhe bark A', 'Trupi i sipërm A', 'Këmbë dhe bark B']);
    expect(names('upperLowerTurns', 2)[0]).toBe('Trupi i sipërm B');
  });

  it('puts walking between the strength days', () => {
    const { workouts } = ready({ ...strong, level: 'beginner', days_per_week: 5 });
    expect(fitnessWeek(workouts, 5).map((w) => w.exercises.length > 0)).toEqual([true, false, true, false, true]);
  });

  it('uses heavy weights on strength days, and always the main lift of the day', () => {
    const four = ready({ ...strong, split: 'strengthMuscle' }).workouts;
    const reps = four.map((w) => w.items.filter((i) => i.loaded && !(programExercises[i.id] as ProgramExercise).reps).map((i) => i.amount.join('–')));
    expect(new Set([...reps[0], ...reps[1]])).toEqual(new Set(['5–6']));
    expect(new Set([...reps[2], ...reps[3]])).not.toContain('5–6');
    for (let member_number = 0; member_number < 30; member_number++)
      expect(ready({ ...strong, member_number, split: 'mainLift' }).workouts.map((w) => w.items[0].id)).toEqual(['barbellSquat', 'bench', 'deadlift', 'overheadPress']);
  });

  it('gives every big muscle work each week', () => {
    for (const id of all) for (const days_per_week of daysOf(id)) for (const level of ['middle', 'advanced'] as const) for (let member_number = 0; member_number < 10; member_number++) {
      const profile: Member = { ...strong, level, days_per_week, member_number, split: id };
      if (!splitChoices(profile, well(), training).includes(id)) continue;
      const sets = setsPerMuscle(ready(profile).workouts.flatMap((w) => w.items.map((i) => ({ ...programExercises[i.id], sets: i.sets }))));
      for (const muscle of ['chest', 'upper-back', 'quadriceps', 'hamstring', 'gluteal', 'deltoids'] as const)
        expect(sets[muscle] ?? 0, `${id} ${days_per_week} ${muscle}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('gives members with the same answers different programs', () => {
    for (const id of all) for (const days_per_week of daysOf(id)) {
      const programs = new Set(Array.from({ length: 50 }, (_, i) => JSON.stringify(ready({ ...strong, days_per_week, split: id, member_number: i + 1 }).workouts)));
      expect(programs.size, `${id} ${days_per_week}`).toBe(50);
    }
  });

  it('knows a workout by its name, and which of them are heavy or light', () => {
    for (const { weeks } of all.map(splitOf)) for (const w of Object.values(weeks).flat()) {
      expect(workoutName(w.name)).toBe(w.name);
      expect(doseOf(w.name), w.name).toBe(w.dose);
    }
    expect(doseOf('Legs, strength')).toBe('strength');
  });

  it('compares weights only with days of the same kind', () => {
    const squat = (id: string, name: string): SavedWorkout => ({ id, name, performed_on: '2026-12-20', minutes: 30, exercises: [{ id: 'barbellSquat', name: '', kind: 'weight', perSide: false, sets: [{ kg: 100, reps: 5 }] }] });
    const workouts = [squat('heavy', 'Këmbë, forcë'), squat('muscle', 'Këmbë, muskuj'), squat('own', 'Këmbë')];
    const kept = (name: string, goal: Member['goal']) => comparable(workouts, name, goal).filter((w) => w.exercises.length).map((w) => w.id);
    expect(kept('Këmbë, forcë', 'muscle')).toEqual(['heavy']);
    expect(kept('Këmbë, muskuj', 'muscle')).toEqual(['muscle', 'own']);
    expect(kept('Këmbë', 'strength')).toEqual(['heavy', 'own']);
  });
});
