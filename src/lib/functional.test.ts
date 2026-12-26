import { describe, expect, it } from 'vitest';
import { goals, levels, minuteOptions, soreAreas } from '../account/options';
import { programExercises, type ProgramExercise } from '../data/fitnessProgram';
import { roundRests } from '../data/functionalProgram';
import { buildFunctionalProgram, type FunctionalWorkout } from './functional';
import { doneSets, newDraft, nextExercise, restAfter, withNextRound, withoutEmptyRound } from './training';
import { functionalWeek, functionalWorkouts } from './week';

type Profile = Parameters<typeof buildFunctionalProgram>[0];
type Health = NonNullable<Parameters<typeof buildFunctionalProgram>[1]>;
const training = { today: '2026-12-26', workouts: [] };
const base: Profile = {
  member_number: 7, birth_year: 1995, trained_lately: true, program_from: '2026-06-01', height_cm: 170, weight_kg: 65,
  goal: 'fitness', level: 'middle', place: 'gym', equipment: [], days_per_week: 3, minutes: 30,
};
const well = (over: Partial<Health> = {}): Health => ({ needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, pregnancy: false, recent_birth: false, sore_areas: [], ...over });
const week = (over: Partial<Profile> = {}, health = well()): FunctionalWorkout[] => {
  const program = buildFunctionalProgram({ ...base, ...over }, health, training);
  return program.status === 'ready' ? program.workouts : [];
};
const idsOf = (workouts: FunctionalWorkout[]) => workouts.flatMap((w) => [...w.strength, ...w.round].map((e) => e.id));

const every: (Pick<Profile, 'minutes' | 'level' | 'place' | 'goal'> & { birth_year: number })[] = [];
for (const { value: minutes } of minuteOptions) for (const { value: level } of levels)
  for (const place of ['home', 'gym'] as const) for (const { value: goal } of goals) for (const birth_year of [1995, 1955]) every.push({ minutes, level, place, goal, birth_year });

describe('functional training', () => {
  it('fits the time of every member', () => {
    for (const member of every) for (const w of week(member)) {
      const text = JSON.stringify({ member, minutes: w.minutes, round: w.round.map((r) => [r.id, r.sets, r.rest]), strength: w.strength.map((r) => [r.id, r.sets, r.rest]) });
      expect(w.minutes, text).toBeLessThanOrEqual(member.minutes + 3);
      expect(w.minutes, text).toBeGreaterThanOrEqual(member.minutes * 0.6);
      expect(w.round.length, text).toBeGreaterThanOrEqual(3);
      expect(new Set(w.round.map((r) => r.id)).size, text).toBe(w.round.length);
      expect(w.strength.length > 0, text).toBe(member.minutes >= 30);
    }
  });

  it('gives beginners two rounds first, and nobody more than four', () => {
    for (const member of every) for (const w of week({ ...member, program_from: '2026-12-26' })) {
      expect(w.round[0].sets).toBeLessThanOrEqual(member.level === 'beginner' ? 2 : 4);
      expect(w.round[0].sets).toBeGreaterThanOrEqual(1);
    }
  });

  it('rests as approved', () => {
    for (const { value: level } of levels) for (const w of week({ level })) expect(w.round.every((r) => r.rest === roundRests[level])).toBe(true);
    for (const w of week({ birth_year: 1955, level: 'advanced' })) expect(w.round.every((r) => r.rest === 60)).toBe(true);
  });

  it('keeps hard exercises from those who should not do them', () => {
    for (let member_number = 0; member_number < 60; member_number++) for (const member of every) {
      const ids = idsOf(week({ ...member, member_number }));
      if (member.birth_year === 1955) for (const id of ['bearCrawl', 'kettlebellSwing', 'farmersWalk']) expect(ids).not.toContain(id);
      if (member.level === 'beginner' || member.place === 'home') expect(ids).not.toContain('kettlebellSwing');
      for (const id of ['boxJump', 'burpee']) expect(ids).not.toContain(id);
    }
    const birth = idsOf(Array.from({ length: 40 }, (_, member_number) => week({ member_number }, well({ recent_birth: true }))).flat());
    for (const id of ['bearCrawl', 'kettlebellSwing']) expect(birth).not.toContain(id);
  });

  it('trains balance from 65', () => {
    for (const minutes of [20, 30, 45] as const) for (const w of week({ birth_year: 1955, minutes })) expect(w.round.map((r) => r.id)).toContain('birdDog');
  });

  it('offers jumps only to advanced members without sore joints', () => {
    const jumps = (over: Partial<Profile>, health = well()) => { const p = buildFunctionalProgram({ ...base, ...over }, health, training); return p.status === 'ready' ? p.jumps : null; };
    expect(idsOf(jumps({ level: 'advanced' })!)).toEqual(expect.arrayContaining(['boxJump', 'burpee']));
    expect(jumps({ level: 'middle' })).toBeNull();
    expect(jumps({ level: 'advanced', birth_year: 1955 })).toBeNull();
    expect(jumps({ level: 'advanced' }, well({ sore_areas: ['knees'] }))).toBeNull();
    expect(jumps({ level: 'advanced' }, well({ recent_birth: true }))).toBeNull();
  });

  it('has a timed round once a week, for advanced members only', () => {
    expect(week({ level: 'advanced' }).filter((w) => w.timed)).toHaveLength(1);
    for (const level of ['beginner', 'middle'] as const) expect(week({ level }).some((w) => w.timed)).toBe(false);
    expect(week({ level: 'advanced', birth_year: 1955 }).some((w) => w.timed)).toBe(false);
  });

  it('follows the health answers', () => {
    const status = (health: Health) => buildFunctionalProgram(base, health, training).status;
    expect(status(well({ pregnancy: true }))).toBe('pregnancy');
    expect(status(well({ needs_doctor: true }))).toBe('doctor');
    expect(status(well({ needs_doctor: true, doctor_agreed: true }))).toBe('ready');
  });

  it('gives different members different weeks', () => {
    const weeks = new Set(Array.from({ length: 200 }, (_, member_number) => JSON.stringify(idsOf(week({ member_number })))));
    expect(weeks.size).toBe(200);
  });

  it('walks on the fourth day', () => {
    const four = functionalWeek(week({ days_per_week: 4 }), 4);
    expect(four).toHaveLength(4);
    expect(functionalWeek(week({ days_per_week: 2 }), 2)).toHaveLength(2);
    expect(four[1].exercises.some((e) => e.plan.circuit)).toBe(false);
  });

  it('leaves out exercises for sore areas', () => {
    for (const { value: area } of soreAreas) for (const member of every) {
      const program = buildFunctionalProgram({ ...base, ...member }, well({ sore_areas: [area] }), training);
      const avoided = idsOf(program.status === 'ready' ? [...program.workouts, ...(program.jumps ?? [])] : []).filter((id) => (programExercises[id] as ProgramExercise).avoid.includes(area));
      expect(avoided, area).toEqual([]);
      expect(program.status, `${area} ${JSON.stringify(member)}`).toBe('ready');
    }
  });

  it('does one round less in an easier week and after two hard workouts', () => {
    const hard = ['2026-12-23', '2026-12-25'].map((performed_on, i) => ({ id: String(i), name: 'Funksionale A', performed_on, minutes: 30, feeling: 'hard' as const, exercises: [{ id: 'plank', name: 'Dërrasa', kind: 'time' as const, perSide: false, sets: [{ done: true, seconds: 20 }] }] }));
    const tired = buildFunctionalProgram(base, well(), { today: '2026-12-26', workouts: hard });
    if (tired.status !== 'ready') throw new Error(tired.status);
    expect(tired.stage.tired).toBe(true);
    expect(tired.workouts[0].round[0].sets).toBeLessThan(week()[0].round[0].sets);
  });
});

describe('a functional workout on the workout page', () => {
  const draftOf = (w: FunctionalWorkout) => { const [workout] = functionalWorkouts([w]); return newDraft({ ...workout, plans: workout.exercises.map((e) => e.plan) }, '2026-12-26'); };
  const tick = (draft: ReturnType<typeof draftOf>, i: number) => ({ ...draft, exercises: draft.exercises.map((e, j) => (j === i ? { ...e, sets: e.sets.map((s, n) => (n === doneSets(e) ? { ...s, done: true } : s)) } : e)) });

  it('does the strength sets first, then goes round', () => {
    const w = week()[0];
    let draft = draftOf(w);
    const first = w.strength.length;
    draft.exercises.slice(0, first).forEach((e, i) => e.sets.forEach(() => { draft = tick(draft, i); }));
    expect(nextExercise(draft, first - 1)).toBe(first);
    let at = first;
    const order: number[] = [];
    for (let n = 0; n < w.round.length * w.round[0].sets; n++) {
      order.push(at);
      const exercise = draft.exercises[at];
      draft = tick(draft, at);
      const last = n % w.round.length === w.round.length - 1;
      expect(restAfter(draft, exercise)).toBe(last ? 60 : exercise.rest);
      at = nextExercise(draft, at) ?? -1;
    }
    expect(at).toBe(-1);
    expect(order.slice(0, w.round.length * 2)).toEqual([...w.round, ...w.round].map((_, i) => first + (i % w.round.length)));
  });

  it('adds rounds while the clock runs, and drops the empty one at the end', () => {
    const w = week({ level: 'advanced', minutes: 20 }).find((one) => one.timed)!;
    let draft = draftOf(w);
    expect(draft.timed).toBe(15);
    expect(draft.exercises.every((e) => e.sets.length === 1)).toBe(true);
    draft.exercises.forEach((_, i) => { expect(withNextRound(draft)).toBe(draft); draft = tick(draft, i); });
    draft = withNextRound(draft);
    expect(draft.exercises.every((e) => e.sets.length === 2)).toBe(true);
    expect(withoutEmptyRound(draft).exercises.every((e) => e.sets.length === 1)).toBe(true);
    draft = tick(draft, 0);
    expect(withoutEmptyRound(draft)).toBe(draft);
  });
});
