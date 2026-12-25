import { describe, expect, it } from 'vitest';
import { equipmentOptions, goals, levels, minuteOptions, soreAreas, type Equipment, type SoreArea } from '../account/options';
import { programExercises, type ProgramExercise } from '../data/fitnessProgram';
import { dayOptions, placeOptions } from '../data/plans';
import { buildFitnessProgram, secondsFor, swapChoices } from './program';

const subsets = <T,>(all: readonly T[]) => Array.from({ length: 2 ** all.length }, (_, mask) => all.filter((_, i) => mask & (1 << i)));
const values = <T,>(options: readonly { value: T }[]) => options.map((o) => o.value);
const equipmentSets = subsets<Equipment>(values(equipmentOptions));
const well = (sore_areas: SoreArea[] = []) => ({ needs_doctor: false, doctor_agreed: false, pregnancy: false, sore_areas });
const member: Parameters<typeof buildFitnessProgram>[0] = { goal: 'fitness', level: 'middle', place: 'gym', equipment: [], days_per_week: 3, minutes: 30 };

/** Every set of answers that can change the program. */
function* everyMember() {
  for (const goal of values(goals)) for (const level of values(levels)) for (const place of values(placeOptions))
    for (const equipment of place === 'home' ? equipmentSets : [[]]) for (const days_per_week of values(dayOptions))
      for (const minutes of values(minuteOptions)) yield { goal, level, place, equipment, days_per_week, minutes };
}

describe('buildFitnessProgram', () => {
  it('gives every member without pain a full week that fits their minutes', () => {
    const problems: string[] = [];
    for (const profile of everyMember()) {
      const program = buildFitnessProgram(profile, well());
      if (program.status !== 'ready') { problems.push(`${program.status}: ${JSON.stringify(profile)}`); continue; }
      if (program.workouts.length !== profile.days_per_week) problems.push(`days: ${JSON.stringify(profile)}`);
      for (const w of program.workouts) {
        const minutes = w.warmUp + w.coolDown + w.items.reduce((sum, i) => sum + secondsFor(i), 0) / 60;
        if (w.items.length < 3 || w.items.some((i) => i.sets < 2) || minutes > profile.minutes) problems.push(`${w.name} ${minutes}: ${JSON.stringify(profile)}`);
        if (w.circuit && new Set(w.items.map((i) => i.sets)).size !== 1) problems.push(`rounds: ${JSON.stringify(profile)}`);
        if (new Set(w.items.map((i) => i.id)).size !== w.items.length) problems.push(`repeat: ${JSON.stringify(profile)}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('never gives an exercise that loads a painful area or needs equipment the member lacks', () => {
    const problems: string[] = [];
    for (const profile of everyMember()) for (const sore of subsets(values(soreAreas))) {
      const program = buildFitnessProgram(profile, well(sore));
      if (program.status !== 'ready') {
        if (sore.length < 2) problems.push(`no program: ${sore} ${JSON.stringify(profile)}`);
        continue;
      }
      for (const { id } of program.workouts.flatMap((w) => w.items)) {
        const exercise: ProgramExercise = programExercises[id];
        const has: string[] = profile.place === 'home' ? profile.equipment : ['gym'];
        if (exercise.avoid.some((a) => sore.includes(a)) || (exercise.needs && !exercise.needs.some((n) => has.includes(n)))) problems.push(`${id}: ${sore}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('trains biceps and triceps in the gym, and keeps the side plank at home', () => {
    const idsOf = (profile: Partial<typeof member>) => {
      const program = buildFitnessProgram({ ...member, minutes: 45, ...profile }, well());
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
    const advanced: typeof member = { ...member, level: 'advanced', goal: 'strength' };
    expect(buildFitnessProgram(advanced, health)).toEqual({ status: 'doctor' });
    expect(buildFitnessProgram(advanced, { ...health, doctor_agreed: true }).status).toBe('ready');
    expect(buildFitnessProgram(advanced, { ...health, doctor_agreed: true })).toEqual(buildFitnessProgram({ ...advanced, level: 'beginner' }, well()));
  });

  it('gives no program during and after pregnancy, even when a doctor agrees', () => {
    expect(buildFitnessProgram(member, { needs_doctor: true, doctor_agreed: true, pregnancy: true, sore_areas: [] })).toEqual({ status: 'pregnancy' });
  });

  it('works without health answers, because members may skip them', () => {
    expect(buildFitnessProgram(member, null)).toEqual(buildFitnessProgram(member, well()));
  });
});

describe('swapChoices', () => {
  const used = ['gobletSquat', 'cableRow'];
  it('offers only exercises for the same slot that suit the member and are not in the workout yet', () => {
    const choices = swapChoices({ id: 'gobletSquat', slot: 'squat', sets: 3 }, used, { ...member, level: 'beginner' }, well(['knees'])).map((c) => c.id);
    expect(choices).toEqual([]);
    const ids = swapChoices({ id: 'gobletSquat', slot: 'squat', sets: 3 }, used, { ...member, level: 'beginner' }, well()).map((c) => c.id);
    expect(ids).toEqual(['legPress', 'bodySquat']);
  });
  it("keeps members with a doctor's yes at the beginner level", () => {
    const health = { ...well(), needs_doctor: true, doctor_agreed: true };
    const ids = swapChoices({ id: 'gobletSquat', slot: 'squat', sets: 3 }, used, { ...member, level: 'advanced' }, health).map((c) => c.id);
    expect(ids).not.toContain('barbellSquat');
  });
});
