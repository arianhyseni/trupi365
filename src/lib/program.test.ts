import { describe, expect, it } from 'vitest';
import { equipmentOptions, goals, levels, minuteOptions, soreAreas, type Equipment, type SoreArea } from '../account/options';
import { exerciseMinutes, equals, notAfterBirth, programExercises, type ProgramExercise } from '../data/fitnessProgram';
import { dayOptions, placeOptions } from '../data/plans';
import { strengthDays } from '../data/splits';
import { buildFitnessProgram, cardioAdvice, secondsFor, swapChoices, type Program } from './program';
import type { Training } from './progress';
import { setsPerMuscle } from './volume';

const subsets = <T,>(all: readonly T[]) => Array.from({ length: 2 ** all.length }, (_, mask) => all.filter((_, i) => mask & (1 << i)));
const values = <T,>(options: readonly { value: T }[]) => options.map((o) => o.value);
const soreSets = subsets(values(soreAreas));
const equipmentSets = subsets<Equipment>(values(equipmentOptions));
const well = (sore_areas: SoreArea[] = []) => ({ needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, pregnancy: false, recent_birth: false, sore_areas });
type Member = Parameters<typeof buildFitnessProgram>[0];
/** Member number 0 gets the first choice everywhere. */
const base = { member_number: 0, birth_year: 1995, trained_lately: true, program_from: '2026-12-01' };
const member: Member = { ...base, goal: 'fitness', level: 'middle', place: 'gym', equipment: [], days_per_week: 3, minutes: 30 };
const training: Training = { today: '2026-12-25', workouts: [] };
const buildAt = (at: Training, profile: Member, health: Parameters<typeof buildFitnessProgram>[1] = well()) => buildFitnessProgram(profile, health, at);
const build = (profile: Member, health?: Parameters<typeof buildFitnessProgram>[1]) => buildAt(training, profile, health);
const itemsOf = (program: Program) => (program.status === 'ready' ? program.workouts.flatMap((w) => w.items) : []);
/** One workout on each of these days, newest first. */
const trainedOn = (...days: string[]): Training => ({ today: training.today, workouts: days.map((performed_on, i) => ({ id: String(i), name: 'A', performed_on, minutes: 30, exercises: [] })) });

/** Every set of answers about the week. The numbers and ages take turns. */
function* everyMember(): Generator<Member> {
  let n = 0;
  for (const goal of values(goals)) for (const level of values(levels)) for (const place of values(placeOptions))
    for (const equipment of place === 'home' ? equipmentSets : [[]]) for (const days_per_week of values(dayOptions))
      for (const minutes of values(minuteOptions)) yield { ...base, member_number: ++n, birth_year: [1995, 1980, 1955][n % 3], goal, level, place, equipment, days_per_week, minutes };
}

describe('buildFitnessProgram', () => {
  it('gives every member without pain a full week that fits their minutes', () => {
    const problems: string[] = [];
    for (const profile of everyMember()) {
      const program = build(profile);
      if (program.status !== 'ready') { problems.push(`${program.status}: ${JSON.stringify(profile)}`); continue; }
      if (program.workouts.length !== strengthDays(program.split, profile.days_per_week)) problems.push(`days: ${JSON.stringify(profile)}`);
      for (const w of program.workouts) {
        const minutes = w.items.reduce((sum, i) => sum + secondsFor(i), 0) / 60;
        if (w.items.length < 3 || w.items.some((i) => i.sets < (profile.birth_year === 1995 ? 2 : 1)) || minutes > exerciseMinutes[profile.minutes]) problems.push(`${w.name} ${minutes}: ${JSON.stringify(profile)}`);
        if (w.circuit && new Set(w.items.map((i) => i.sets)).size !== 1) problems.push(`rounds: ${JSON.stringify(profile)}`);
        if (new Set(w.items.map((i) => i.id)).size !== w.items.length) problems.push(`repeat: ${JSON.stringify(profile)}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('never gives an exercise that loads a painful area or needs equipment the member lacks', () => {
    const problems: string[] = [];
    // Each member takes a quarter of the combinations in turn, to keep this test short.
    for (const profile of everyMember()) for (const sore of soreSets.filter((_, i) => (i + profile.member_number) % 4 === 0)) {
      const program = build(profile, well(sore));
      if (program.status !== 'ready') {
        if (sore.length < 2) problems.push(`no program: ${sore} ${JSON.stringify(profile)}`);
        continue;
      }
      for (const { id } of program.workouts.flatMap((w) => w.items)) {
        const exercise: ProgramExercise = programExercises[id];
        const has: string[] = profile.place === 'home' ? ['home', ...profile.equipment] : ['gym'];
        if (exercise.avoid.some((a) => sore.includes(a)) || (exercise.needs && !exercise.needs.some((n) => has.includes(n)))) problems.push(`${id}: ${sore}`);
      }
    }
    expect(problems).toEqual([]);
  }, 30_000);

  it('trains biceps and triceps in the gym, and keeps the side plank at home', () => {
    const idsOf = (profile: Partial<Member>) => {
      const program = build({ ...member, minutes: 45, ...profile });
      return program.status === 'ready' ? program.workouts.map((w) => w.items.map((i) => i.id)) : [];
    };
    for (const goal of values(goals)) {
      const [, , c] = idsOf({ goal });
      expect(c).toEqual(expect.arrayContaining(['curl', 'triceps']));
      expect(c).not.toContain('sidePlank');
      const [, upperA, , upperB] = idsOf({ goal, days_per_week: 4 });
      expect(upperA).toContain('curl');
      expect(upperB).toContain('triceps');
    }
    const home = idsOf({ place: 'home', equipment: ['dumbbells'] })[2];
    expect(home).toEqual(expect.arrayContaining(['curl', 'sidePlank']));
  });

  it('waits for a doctor, then starts at the beginner level', () => {
    const health = { ...well(), needs_doctor: true };
    const advanced: Member = { ...member, level: 'advanced', goal: 'strength' };
    expect(build(advanced, health)).toEqual({ status: 'doctor' });
    expect(build(advanced, { ...health, doctor_agreed: true }).status).toBe('ready');
    expect(build(advanced, { ...health, doctor_agreed: true })).toEqual(build({ ...advanced, level: 'beginner' }));
  });

  it('gives no program during pregnancy, even when a doctor agrees', () => {
    expect(build(member, { needs_doctor: true, doctor_agreed: true, pregnancy: true, sore_areas: [], recent_birth: false, doctor_agreed_on: '2026-12-01' })).toEqual({ status: 'pregnancy' });
  });

  it('works without health answers, because members may skip them', () => {
    expect(build(member, null)).toEqual(build(member));
  });

  it('gives members with the same answers different programs', () => {
    const problems: string[] = [];
    for (const level of values(levels)) for (const [place, equipment] of [['gym', []], ['home', []], ['home', ['dumbbells']]] as [Member['place'], Equipment[]][])
      for (const days_per_week of values(dayOptions)) for (const minutes of values(minuteOptions)) for (const [birth_year, count] of [[1995, 90], [1955, 36]]) {
        const programs = new Set(Array.from({ length: count }, (_, i) =>
          JSON.stringify(itemsOf(build({ ...member, level, place, equipment, days_per_week, minutes, birth_year, member_number: i + 1 })).map((item) => item.id))));
        if (programs.size !== count) problems.push(`${programs.size} of ${count}: ${level} ${place} ${equipment} ${days_per_week} × ${minutes}, ${birth_year}`);
      }
    expect(problems).toEqual([]);
  });

  it('only offers variations that train the same muscle', () => {
    for (const [id, others] of Object.entries(equals)) for (const other of others) {
      const { main, helping } = (programExercises as Record<string, ProgramExercise>)[id];
      expect(programExercises[other].main.some((m) => [...main, ...helping].includes(m)), `${id}: ${other}`).toBe(true);
    }
  });

  it('gives enough chest work to members who want muscle and have the time', () => {
    for (const level of ['middle', 'advanced'] as const) for (const [days_per_week, minutes, least] of [[3, 45, 10], [4, 30, 8], [4, 45, 10]] as const) for (let n = 0; n < 30; n++) {
      const items = itemsOf(build({ ...member, member_number: n, goal: 'muscle', level, days_per_week, minutes }));
      const sets = setsPerMuscle(items.map((item) => ({ ...programExercises[item.id], sets: item.sets })));
      expect(sets.chest, `${days_per_week} × ${minutes}`).toBeGreaterThanOrEqual(least);
    }
  });

  it('starts members who did not train lately with 4 easy weeks', () => {
    const rested: Member = { ...member, level: 'advanced', goal: 'strength', trained_lately: false };
    const easy = build({ ...rested, level: 'beginner', trained_lately: true });
    expect(build(rested)).toEqual(easy);
    expect(buildAt(trainedOn('2026-12-22', '2026-12-16', '2026-12-10', '2026-12-04'), rested)).toEqual(easy);
    expect(buildAt(trainedOn('2026-12-22', '2026-12-16', '2026-12-10', '2026-12-04', '2026-11-30', '2026-11-26', '2026-11-20'), { ...rested, program_from: '2026-11-20' })).not.toEqual(easy);
    // Workouts from before the answers don't count.
    expect(buildAt(trainedOn('2026-12-22', '2026-11-20'), { ...rested, program_from: '2026-12-22' })).toEqual(buildAt(trainedOn('2026-12-22', '2026-11-20'), { ...rested, level: 'beginner', program_from: '2026-12-22' }));
  });

  it('protects members after a birth: no program without a doctor, then light weeks', () => {
    const health = { ...well(), needs_doctor: true, recent_birth: true };
    expect(build(member, health)).toEqual({ status: 'doctor' });
    for (let n = 0; n < 50; n++) {
      const items = itemsOf(build({ ...member, member_number: n, level: 'advanced' }, { ...health, doctor_agreed: true, doctor_agreed_on: '2026-12-20' }));
      expect(items.length).toBeGreaterThan(0);
      for (const { id } of items) {
        expect(notAfterBirth).not.toContain(id);
        expect((programExercises[id] as ProgramExercise).barbell).toBeUndefined();
      }
    }
  });

  it('gives members from 65 full rest and 10 to 15 repetitions, and from 40 only in the first weeks', () => {
    const senior = build({ ...member, birth_year: 1955, minutes: 20, goal: 'strength' });
    expect(senior.status === 'ready' && senior.workouts.some((w) => w.circuit)).toBe(false);
    for (const item of itemsOf(senior)) {
      expect(item.rest).toBeGreaterThanOrEqual(60);
      if (item.loaded) expect(item.amount).toEqual([10, 15]);
    }
    const older: Member = { ...member, birth_year: 1980, goal: 'strength', program_from: '2026-11-01' };
    const squat = (at: Training) => itemsOf(buildAt(at, older))[0].amount;
    expect(squat(training)).toEqual([10, 15]);
    expect(squat(trainedOn('2026-12-22', '2026-12-16', '2026-12-10', '2026-12-04', '2026-11-30', '2026-11-25'))).toEqual([5, 6]);
  });

  it('gives one set less in the week after 4 normal ones, but not to beginners', () => {
    const weekly = trainedOn('2026-12-20', '2026-12-13', '2026-12-06', '2026-11-29', '2026-11-26');
    const total = (at: Training, level: Member['level']) => itemsOf(buildAt(at, { ...member, level })).reduce((sum, i) => sum + i.sets, 0);
    expect(total(weekly, 'middle')).toBe(total(training, 'middle') - itemsOf(build(member)).length);
    expect(total(weekly, 'beginner')).toBe(total(training, 'beginner'));
  });

  it('moves on to a harder exercise after two workouts at the highest number', () => {
    const home: Member = { ...member, level: 'beginner', place: 'home' };
    const did = (...results: number[]): Training => ({ today: training.today, workouts: results.map((reps, i) => ({
      id: String(i), name: 'A', performed_on: `2026-12-${22 - i}`, minutes: 30, exercises: [{ id: 'kneePushUp', name: '', kind: 'reps', perSide: false, sets: [{ reps }, { reps }] }],
    })) });
    const first = (at: Training) => itemsOf(buildAt(at, home)).map((i) => i.id);
    expect(first(did(12, 12))).toContain('pushUp');
    expect(first(did(12, 11))).not.toContain('pushUp');
  });
});

describe('two hard workouts in a row', () => {
  it('take one set off every exercise, once', () => {
    const answer = (feeling?: 'hard') => ({ ...trainedOn('2026-12-23', '2026-12-21'), workouts: trainedOn('2026-12-23', '2026-12-21').workouts.map((w) => ({ ...w, feeling, exercises: [{ id: 'x', name: '', kind: 'reps' as const, perSide: false, sets: [{ reps: 8 }] }] })) });
    const sets = (t: Training) => { const p = buildFitnessProgram(member, null, t); return p.status === 'ready' ? p.workouts.flatMap((w) => w.items.map((i) => i.sets)) : []; };
    expect(sets(answer()).length).toBeGreaterThan(0);
    expect(sets(answer('hard'))).toEqual(sets(answer()).map((n) => Math.max(1, n - 1)));
  });
});

describe('back after a break', () => {
  it('takes one set off every exercise until the easy time is over', () => {
    const sets = (...days: string[]) => itemsOf(buildAt(trainedOn(...days), { ...member, program_from: '2026-12-01' })).map((i) => i.sets);
    const usual = sets('2026-12-23', '2026-12-21');
    expect(sets('2026-12-17', '2026-12-15')).toEqual(usual.map((n) => Math.max(1, n - 1)));
    expect(sets('2026-12-24', '2026-12-10')).toEqual(usual.map((n) => Math.max(1, n - 1)));
  });
});

describe('cardioAdvice', () => {
  const stage = { goal: 'weight' as const, week: 1, afterBirth: false, easy: false };
  const body = { height_cm: 170, weight_kg: 70 };
  it('adds 15 minutes a week up to 150, and leaves out jumps for heavier members', () => {
    expect(cardioAdvice(stage, body)).toContain('ec 60 minuta');
    expect(cardioAdvice({ ...stage, week: 4 }, body)).toContain('ec 105 minuta');
    expect(cardioAdvice({ ...stage, week: 20 }, body)).toContain('ec 150 minuta');
    expect(cardioAdvice(stage, body)).not.toContain('kërcime');
    expect(cardioAdvice(stage, { ...body, weight_kg: 95 })).toContain('pa kërcime');
  });
});

describe('swapChoices', () => {
  const used = ['gobletSquat', 'cableRow'];
  it('offers only exercises for the same slot that suit the member and are not in the workout yet', () => {
    const choices = swapChoices({ id: 'gobletSquat', slot: 'squat', sets: 3 }, used, { ...member, level: 'beginner' }, well(['knees']), training).map((c) => c.id);
    expect(choices).toEqual([]);
    const ids = swapChoices({ id: 'gobletSquat', slot: 'squat', sets: 3 }, used, { ...member, level: 'beginner' }, well(), training).map((c) => c.id);
    expect(ids).toEqual(['legPress', 'bodySquat']);
  });
  it("keeps members with a doctor's yes at the beginner level", () => {
    const health = { ...well(), needs_doctor: true, doctor_agreed: true };
    const ids = swapChoices({ id: 'gobletSquat', slot: 'squat', sets: 3 }, used, { ...member, level: 'advanced' }, health, training).map((c) => c.id);
    expect(ids).not.toContain('barbellSquat');
  });
});
