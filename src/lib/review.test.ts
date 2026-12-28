import { describe, expect, it } from 'vitest';
import { equipmentOptions, goals, levels, minuteOptions, type Profile, type SavedHealth } from '../account/options';
import { dayOptions, placeOptions } from '../data/plans';
import { ownLibrary, suggestedDose, withMinutes, type OwnDay, type OwnExercise } from './ownProgram';
import { copyOfWeek } from './siteWeek';
import { splitChoices, stageOf } from './program';
import { missingMuscles, reviewOwn, severityOf, verdictOf } from './review';

const training = { today: '2026-12-27', workouts: [] };
const arta: Profile = {
  member_number: 7, first_name: 'Arta', avatar: null, sex: 'f', birth_year: 1995, height_cm: null, weight_kg: null, sport: 'fitness', goal: 'fitness', target_date: null, target_weight_kg: null, level: 'beginner',
  trained_lately: true, program_from: '2026-12-01', place: 'gym', equipment: [], days_per_week: 3, training_days: null, split: null, minutes: 45, jumps: false, program_edits: [], push_start: null,
};
const well: SavedHealth = {
  heart_condition: false, chest_pain: false, dizziness: false, joint_problem: false, heart_medicine: false, pregnancy: false, recent_birth: false, other_reason: false,
  questions_version: 2, sore_areas: [], needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null,
};
const stage = (change: Partial<Profile> = {}, health = well) => stageOf({ ...arta, ...change }, health, training);
const add = (id: string, change: Partial<OwnExercise> = {}): OwnExercise => ({ ...suggestedDose(id, stage()), sets: 3, ...change });
const on = (day: number, ...exercises: OwnExercise[]): OwnDay => ({ day, name: '', exercises });
const find = (days: OwnDay[], id: string, change: Partial<Profile> = {}, health = well) => reviewOwn(days, stage(change, health), health).find((r) => r.id.startsWith(id));

/** Presses the first button until nothing is left. */
function fixAll(days: OwnDay[], profile: Profile, health = well) {
  const now = stageOf(profile, health, training);
  let remarks = reviewOwn(days, now, health, profile.split);
  let steps = 0;
  for (; remarks.length && steps < 60; steps++) {
    days = remarks[0].fix.days;
    remarks = reviewOwn(days, now, health, profile.split);
  }
  return { days, remarks, steps };
}

const good = [
  on(0, add('legPress'), add('chestMachine'), add('latPulldown'), add('plank'), add('calfRaise')),
  on(2, add('rdl'), add('machineShoulderPress'), add('cableRow'), add('curl'), add('triceps')),
  on(4, add('gobletSquat'), add('seatedLegCurl'), add('chestMachine'), add('latPulldown'), add('plank'), add('calfRaise')),
];

describe('review of an own program', () => {
  it('approves a balanced week, and says nothing about an empty one', () => {
    expect(reviewOwn(good, stage(), well)).toEqual([]);
    expect(verdictOf([])).toBe('approved');
    expect(reviewOwn([], stage(), well)).toEqual([]);
  });

  it('warns about an exercise above the level, more when it is two levels', () => {
    expect(find([on(0, add('boxJump'))], 'level')?.severity).toBe('high');
    expect(find([on(0, add('barbellSquat'))], 'level')?.severity).toBe('middle');
    expect(find([on(0, add('barbellSquat'))], 'level', { level: 'middle' })).toBeUndefined();
    const fixed = find([on(0, add('barbellSquat'))], 'level')!.fix.days[0].exercises[0].id;
    expect(find([on(0, add(fixed))], 'level')).toBeUndefined();
  });

  it('gives a high warning when an exercise loads a painful area', () => {
    const sore = { ...well, sore_areas: ['knees' as const] };
    expect(find([on(0, add('gobletSquat'))], 'level', {}, sore)?.severity).toBe('high');
  });

  it('counts sets in a day and in a week, with more room for the glutes', () => {
    const chest = (sets: number) => [on(0, add('chestMachine', { sets }))];
    expect(find(chest(11), 'day-0-chest')).toBeUndefined();
    expect(find(chest(12), 'day-0-chest')?.severity).toBe('middle');
    expect(find(chest(17), 'day-0-chest')?.severity).toBe('high');
    const week = (sets: number) => [0, 2, 4].map((d) => on(d, add('chestMachine', { sets })));
    expect(find(week(5), 'week-chest')?.severity).toBe('low');
    expect(find(week(7), 'week-chest')?.severity).toBe('high');
    expect(find(week(6), 'week-chest', { level: 'middle' })).toBeUndefined();
    expect(find([on(0, add('hipAbductionMachine', { sets: 16 }))], 'day-0-gluteal')).toBeUndefined();
  });

  it('asks for forgotten muscles and for enough pulling', () => {
    expect(find([on(0, add('chestMachine'))], 'none')?.severity).toBe('middle');
    expect(find([on(0, add('chestMachine', { sets: 7 }), add('cableRow'))], 'push')?.severity).toBe('middle');
    expect(find([on(0, add('chestMachine', { sets: 6 }), add('cableRow'))], 'push')).toBeUndefined();
  });

  it('wants rest between days for the same muscle, also from Sunday to Monday, and moves the days', () => {
    const chest = (a: number, b: number) => [on(a, add('chestMachine', { sets: 6 })), on(b, add('chestMachine', { sets: 6 }))];
    expect(find(chest(0, 2), 'clash')).toBeUndefined();
    const clash = find(chest(0, 6), 'clash')!;
    expect(clash.severity).toBe('middle');
    expect(find(clash.fix.days, 'clash')).toBeUndefined();
    expect(clash.fix.days).toHaveLength(2);
  });

  it('wants rest days, and fewer training days for beginners', () => {
    const days = (count: number) => Array.from({ length: count }, (_, d) => on(d, add('plank')));
    expect(find(days(7), 'days', { level: 'advanced' })?.severity).toBe('high');
    expect(find(days(6), 'days', { level: 'advanced' })).toBeUndefined();
    expect(find(days(5), 'days')?.severity).toBe('middle');
    expect(find(days(4), 'days')).toBeUndefined();
  });

  it('wants a long rest after heavy sets, and reps near the goal', () => {
    const rushed = find([on(0, add('legPress', { amount: [5, 6], rest: 60 }))], 'rushed')!;
    expect(rushed.severity).toBe('middle');
    expect(find(rushed.fix.days, 'rushed')).toBeUndefined();
    expect(find([on(0, add('legPress', { amount: [5, 6], rest: 90 }))], 'rushed')).toBeUndefined();
    expect(find([on(0, add('legPress', { amount: [20, 25] }))], 'reps')?.severity).toBe('low');
  });

  it('watches the time and the order', () => {
    const many = (sets: number) => [on(0, ...['legPress', 'chestMachine', 'cableRow', 'rdl', 'machineShoulderPress', 'latPulldown'].map((id) => add(id, { sets, rest: 120 })))];
    expect(find(many(4), 'long')?.severity).toBe('low');
    expect(find(many(6), 'long')?.severity).toBe('middle');
    expect(find(many(9), 'long')?.severity).toBe('high');
    expect(find([on(0, add('legPress'), add('boxJump'))], 'order', { level: 'advanced' })?.severity).toBe('middle');
    expect(find([on(0, add('triceps'), add('chestMachine'))], 'order')?.fix.days[0].exercises.map((e) => e.id)).toEqual(['chestMachine', 'triceps']);
  });

  it('puts the most serious remark first and gives each check its own', () => {
    const remarks = reviewOwn([on(0, add('chestMachine', { sets: 12 }), add('boxJump'))], stage(), well);
    expect(remarks[0].severity).toBe('high');
    expect(verdictOf(remarks)).toBe('change');
    expect(severityOf(remarks, 'level')).toBe('high');
    expect(severityOf(remarks, 'sets')).toBe('middle');
    expect(severityOf(remarks, 'recovery')).toBeNull();
    expect(missingMuscles(good).size).toBe(0);
  });

  it("finds nothing serious in the site's own programs, and its buttons always lead to an A", () => {
    let n = 0;
    for (const goal of goals) for (const level of levels) for (const place of placeOptions) for (const days of dayOptions) for (const minutes of minuteOptions) {
      const member: Profile = {
        ...arta, member_number: ++n, birth_year: [1995, 1980, 1955][n % 3], goal: goal.value, level: level.value, place: place.value,
        equipment: equipmentOptions.filter((_, i) => n & (1 << i)).map((o) => o.value), days_per_week: days.value, minutes: minutes.value,
      };
      // Every seventh member is enough: goals, levels, places, days and minutes still meet in all pairs.
      if (n % 7) continue;
      for (const split of [null, ...splitChoices(member, null, training)]) {
        const profile = { ...member, split };
        const copy = copyOfWeek(profile, well, training);
        expect(verdictOf(reviewOwn(copy, stageOf(profile, well, training), well, split)), `${split} ${n}`).not.toBe('change');
        expect(fixAll(copy, profile).remarks, `${split} ${n}`).toEqual([]);
      }
    }
  }, 120_000);

  it('does not count cardio as sets, lets it be the warm-up, and shortens it first', () => {
    const cardio = (id: string, minutes: number) => withMinutes(add(id, { sets: 1 }), minutes);
    const day = (exercises: OwnExercise[]): OwnDay[] => [{ day: 0, name: '', exercises }];
    const now = stage({ level: 'advanced' });
    const sets = (exercises: OwnExercise[]) => reviewOwn(day(exercises), now, null).filter((r) => r.check === 'sets');
    expect(sets([add('machineRow', { sets: 11 }), cardio('rowingMachine', 10)])).toEqual([]);
    const order = reviewOwn(day([cardio('bike', 5), add('jumpSquat'), add('barbellSquat')]), now, null).filter((r) => r.id.startsWith('order'));
    expect(order).toEqual([]);
    const long = reviewOwn(day([add('barbellSquat'), cardio('treadmillWalk', 60), cardio('bike', 60)]), now, null).find((r) => r.id === 'long-0')!;
    expect(long.fix.days[0].exercises.map((e) => e.id)).toEqual(['barbellSquat', 'treadmillWalk', 'bike']);
    expect(long.fix.days[0].exercises[0].sets).toBe(3);
  });

  it('leads from any program to an A, without emptying it', () => {
    let seed = 1;
    const random = (below: number) => (seed = (seed * 16807) % 2147483647) % below;
    for (let i = 0; i < 100; i++) {
      const profile: Profile = { ...arta, birth_year: [1995, 1980, 1955][random(3)], level: levels[random(3)].value, goal: goals[random(goals.length)].value, place: random(2) ? 'gym' : 'home', minutes: minuteOptions[random(minuteOptions.length)].value };
      const health: SavedHealth = random(3) ? well : { ...well, sore_areas: [(['knees', 'back', 'shoulders', 'wrists'] as const)[random(4)]] };
      const days = Array.from({ length: 7 }, (_, d) => d).filter(() => random(2)).map((d) => {
        const ids = new Set(Array.from({ length: 1 + random(9) }, () => ownLibrary[random(ownLibrary.length)].id));
        return on(d, ...[...ids].map((id) => {
          const dose = suggestedDose(id, stage());
          const low = 1 + random(25);
          return { ...dose, amount: dose.amount.length === 2 && random(2) ? [low, low + random(5)] as [number, number] : dose.amount, sets: 1 + random(9), rest: 15 * random(10) };
        }));
      });
      if (!days.length) continue;
      const end = fixAll(days, profile, health);
      expect(end.remarks, `program ${i}`).toEqual([]);
      expect(end.days.length, `program ${i}`).toBeGreaterThan(0);
    }
  }, 120_000);
});
