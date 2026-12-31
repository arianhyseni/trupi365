import { afterEach, expect, it } from 'vitest';
import { equipmentOptions, goals, levels, minuteOptions, soreAreas } from '../account/options';
import { exerciseMinutes, programExercises, type ProgramExercise } from '../data/fitnessProgram';
import { dayOptions, placeOptions } from '../data/plans';
import { fitsRule, programRules, ruleText } from '../data/programRules';
import { buildFitnessProgram, secondsFor, type Program } from './program';
import { applyChanges, problemOf, type ExerciseChange, type RuleChange } from './programChanges';

type Member = Parameters<typeof buildFitnessProgram>[0];
type Health = NonNullable<Parameters<typeof buildFitnessProgram>[1]>;
const training = { today: '2026-12-26', workouts: [] };
const well: Health = { needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, pregnancy: false, recent_birth: false, sore_areas: [] };
const member: Member = { member_number: 0, birth_year: 1995, trained_lately: true, program_from: '2026-12-01', goal: 'fitness', level: 'middle', place: 'gym', equipment: [], days_per_week: 3, minutes: 45 };
const build = (profile: Partial<Member>, health: Partial<Health> = {}) => buildFitnessProgram({ ...member, ...profile }, { ...well, ...health }, training);
const itemsOf = (program: Program) => (program.status === 'ready' ? program.workouts.flatMap((w) => w.items) : []);
const yes = (change: RuleChange | ExerciseChange) => ({ change, active: true });

const weightedPlank: ExerciseChange = { exercise: 'weightedPlank', beside: ['plank', 'sidePlank', 'deadBug', 'birdDog'], load: 'hold', needs: ['gym', 'dumbbells'], avoid: ['back', 'neck'] };

/** Everyone who answers differently, with ages and equipment taking turns. */
function everyMember(): Member[] {
  let n = 0;
  return goals.flatMap((goal) => levels.flatMap((level) => placeOptions.flatMap((place) => dayOptions.flatMap((days) => minuteOptions.map((minutes): Member => ({
    ...member, member_number: ++n, birth_year: [1995, 1980, 1955][n % 3], goal: goal.value, level: level.value, place: place.value,
    equipment: equipmentOptions.filter((_, i) => n & (1 << i)).map((o) => o.value), days_per_week: days.value, minutes: minutes.value,
  }))))));
}
const members = everyMember();

function expectFullPrograms(name: string) {
  const problems = members.filter((profile) => {
    const program = build(profile);
    return program.status !== 'ready' || program.workouts.some((w) =>
      w.items.length < 3 || w.items.reduce((sum, i) => sum + secondsFor(i), 0) / 60 > exerciseMinutes[profile.minutes]);
  });
  expect(problems, name).toEqual([]);
}

afterEach(() => applyChanges([]));

it('gives everyone a full program that fits their minutes, also at the limits of every rule', () => {
  for (const [id, rule] of Object.entries(programRules)) for (const edge of [rule.min, rule.max]) {
    const value = typeof rule.read() === 'number' ? edge : [edge, edge] as const;
    expect(problemOf({ rule: id, value }), id).toBeNull();
    applyChanges([yes({ rule: id, value })]);
    expectFullPrograms(`${id} ${edge}`);
  }
  // Everything at its highest at the same time.
  applyChanges(Object.entries(programRules).map(([id, rule]) => yes({ rule: id, value: typeof rule.read() === 'number' ? rule.max : [rule.max, rule.max] })));
  expectFullPrograms('all');
}, 60_000);

it('lets every rule say what the code says now', () => {
  for (const [id, rule] of Object.entries(programRules)) expect(fitsRule(rule, rule.read()), id).toBe(true);
});

it('uses an approved number, the last one when there are two, and goes back without it', () => {
  const rest = () => itemsOf(build({ goal: 'strength' })).find((i) => i.loaded)!.rest;
  expect(rest()).toBe(120);
  applyChanges([yes({ rule: 'rest.strength', value: 150 }), yes({ rule: 'rest.strength', value: 180 })]);
  expect(rest()).toBe(180);
  applyChanges([]);
  expect(rest()).toBe(120);
});

it('skips changes that make no sense', () => {
  const wrong = [
    { rule: 'rest.strength', value: 5 }, { rule: 'rest.strength', value: '180' }, { rule: 'rest.strength', value: [90, 180] }, { rule: 'toString', value: 5 },
    { rule: 'reps.muscle', value: [12, 8] }, { rule: 'reps.muscle', value: 10 },
    { ...weightedPlank, exercise: 'nothing' }, { ...weightedPlank, beside: ['nothing'] }, { ...weightedPlank, beside: [] },
    { ...weightedPlank, avoid: undefined }, { ...weightedPlank, avoid: ['head'] }, { ...weightedPlank, needs: ['car'] }, { ...weightedPlank, load: 'heavy' },
  ] as (RuleChange | ExerciseChange)[];
  const before = members.map((m) => build(m));
  for (const change of wrong) expect(problemOf(change), JSON.stringify(change)).not.toBeNull();
  applyChanges(wrong.map(yes));
  expect(members.map((m) => build(m))).toEqual(before);
});

it('gives a new exercise to some members, and changes nothing for the others', () => {
  const crowd = Array.from({ length: 60 }, (_, member_number) => ({ member_number }));
  const before = crowd.map((m) => itemsOf(build(m)));
  applyChanges([yes(weightedPlank)]);
  expectFullPrograms('weightedPlank');
  const after = crowd.map((m) => itemsOf(build(m)));
  const got = after.map((items) => items.some((i) => (i.id as string) === 'weightedPlank'));
  expect(got).toContain(true);
  expect(got).toContain(false);
  after.forEach((items, n) => { if (!got[n]) expect(items).toEqual(before[n]); });
});

it('never gives a new exercise against pain or missing equipment, from 65, or after a birth', () => {
  applyChanges([yes(weightedPlank)]);
  const has = (profile: Partial<Member>, health?: Partial<Health>) => Array.from({ length: 40 }, (_, member_number) =>
    itemsOf(build({ ...profile, member_number }, health))).some((items) => items.some((i) => (i.id as string) === 'weightedPlank'));
  expect(has({})).toBe(true);
  for (const area of soreAreas) expect(has({}, { sore_areas: [area.value] }), area.value).toBe(!weightedPlank.avoid!.includes(area.value));
  expect(has({ place: 'home' })).toBe(false);
  expect(has({ birth_year: 1950 })).toBe(false);
  expect(has({}, { needs_doctor: true, doctor_agreed: true, doctor_agreed_on: '2026-12-20', recent_birth: true })).toBe(false);
});

it('still knows an exercise that was taken back, so old results can be read', () => {
  applyChanges([{ change: weightedPlank, active: false }]);
  expect((programExercises as Record<string, ProgramExercise>).weightedPlank.name).toBeTruthy();
  expect(members.flatMap((m) => itemsOf(build(m))).some((i) => (i.id as string) === 'weightedPlank')).toBe(false);
});

it('writes numbers the way people say them', () => {
  expect(ruleText(programRules['rest.strength'], 180)).toBe('3\u00a0min');
  expect(ruleText(programRules['rest.strength'], 90)).toBe('90\u00a0s');
  expect(ruleText(programRules['reps.muscle'], [8, 12])).toBe('8–12');
});
