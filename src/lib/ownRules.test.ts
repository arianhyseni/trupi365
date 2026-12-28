import { afterEach, describe, expect, it } from 'vitest';
import type { Profile } from '../account/options';
import { setMemberExercises, type MemberExercise } from '../data/memberExercises';
import { addDays } from './date';
import { newPhase, planWeekOf, readPlan, readyPlans, weeksOf, type OwnPlan } from './ownPlan';
import { daysNow, hasRepeats, mayAdd, ownWeek, readOwnDays, suggestedDose, withSameNames, type OwnDay, type OwnExercise } from './ownProgram';
import { adviceFor, amountFor, maxOf, type Rule } from './ownRules';
import { fiveByFive } from './ownTemplates';
import { competitionPhases, competitionPlan, mayCompete, suggestedAttempts, totalOf, weeksUntil, withAttempt } from './powerlifting';
import { stageOf } from './program';
import { reviewOwn } from './review';
import type { SavedWorkout } from './training';

const TODAY = '2027-01-13';
const arta: Profile = {
  member_number: 7, first_name: 'Arta', avatar: null, sex: 'f', birth_year: 1995, height_cm: null, weight_kg: null, sport: 'fitness', goal: 'strength', target_date: null, target_weight_kg: null, level: 'advanced',
  trained_lately: true, program_from: '2026-06-01', place: 'gym', equipment: [], days_per_week: 3, training_days: null, split: null, minutes: 45, jumps: false, program_edits: [], push_start: null,
};
/** A saved workout with one exercise, some days ago. */
const did = (ago: number, id: string, kg: number | null, reps: number[], name = 'Forca'): SavedWorkout => ({
  id: `${ago}-${id}`, name, performed_on: addDays(TODAY, -ago), minutes: 40, exercises: [{ id, name: id, kind: kg === null ? 'reps' : 'weight', perSide: false, sets: reps.map((r) => ({ reps: r, ...(kg !== null && { kg }) })) }],
});
const training = (...workouts: SavedWorkout[]) => ({ today: TODAY, workouts });
const stage = (workouts: SavedWorkout[] = [], profile = arta) => stageOf(profile, null, training(...workouts));
const linear: Rule = { kind: 'linear', step: 2.5, start: 40 };
const five = { id: 'barbellSquat', sets: 3, range: [5, 5] } as const;
const kgAfter = (workouts: SavedWorkout[], { rule = linear, careful = false, maxes = {}, range = five.range }: { rule?: Rule; careful?: boolean; maxes?: Record<string, number>; range?: readonly [number, number] } = {}) =>
  adviceFor(rule, { ...five, range }, 'Forca', { training: training(...workouts), careful, maxes }).kg;

describe('a fixed increase', () => {
  it('begins at the first weight and adds after every full workout', () => {
    expect(kgAfter([])).toBe(40);
    expect(kgAfter([did(2, 'barbellSquat', 40, [5, 5, 5])])).toBe(42.5);
    // A set that was not done is not a success.
    expect(kgAfter([did(2, 'barbellSquat', 40, [5, 5])])).toBe(40);
  });
  it('repeats after a miss, and goes down 10% after three', () => {
    const miss = (ago: number, kg = 60) => did(ago, 'barbellSquat', kg, [5, 5, 3]);
    expect(kgAfter([miss(2)])).toBe(60);
    expect(kgAfter([miss(2), miss(4)])).toBe(60);
    expect(kgAfter([miss(2), miss(4), miss(6)])).toBe(52.5);
    // Misses with another weight are over.
    expect(kgAfter([miss(2), miss(4), miss(6, 57.5)])).toBe(60);
  });
  it('waits for the highest repetitions of a range', () => {
    const range = [8, 12] as const;
    expect(kgAfter([did(2, 'barbellSquat', 40, [10, 9, 8])], { range })).toBe(40);
    expect(kgAfter([did(2, 'barbellSquat', 40, [12, 12, 12])], { range })).toBe(42.5);
  });
  it('is slower for careful members and lighter after a break', () => {
    const good = (ago: number) => did(ago, 'barbellSquat', 40, [5, 5, 5]);
    expect(kgAfter([good(2)], { careful: true })).toBe(40);
    expect(kgAfter([good(2), good(4)], { careful: true })).toBe(42.5);
    expect(kgAfter([good(20)])).toBe(30);
  });
});

describe('a percentage', () => {
  const rule: Rule = { kind: 'percent', percent: 80 };
  it('uses the typed maximum before the estimate, and never more than 75% for careful members', () => {
    const history = [did(3, 'barbellSquat', 90, [5])];
    expect(maxOf('barbellSquat', {}, training(...history))).toEqual({ kg: 105, typed: false });
    expect(kgAfter(history, { rule })).toBe(82.5);
    expect(kgAfter(history, { rule, maxes: { barbellSquat: 120 } })).toBe(95);
    expect(kgAfter(history, { rule, maxes: { barbellSquat: 120 }, careful: true })).toBe(90);
    expect(kgAfter([], { rule })).toBeNull();
  });
  it('forgets workouts older than twelve weeks', () => {
    expect(maxOf('barbellSquat', {}, training(did(100, 'barbellSquat', 90, [5])))).toBeNull();
  });
});

it('adds repetitions up to the limit', () => {
  const amount = (...workouts: SavedWorkout[]) => amountFor({ kind: 'more', step: 1, most: 12 }, { id: 'pushUp', sets: 2, start: 8 }, 'Forca', 'reps', { training: training(...workouts), careful: false, maxes: {} });
  expect(amount()).toBe(8);
  expect(amount(did(2, 'pushUp', null, [10, 9]))).toBe(10);
  expect(amount(did(2, 'pushUp', null, [12, 12]))).toBe(12);
  expect(amount(did(2, 'pushUp', null, [5, 5]))).toBe(8);
});

describe('the weeks of a plan', () => {
  const plan = readyPlans.find((p) => p.id === 'strength')!;
  const own = (phases = plan.phases, started_on = '2027-01-11'): { days: OwnDay[]; plan: OwnPlan; started_on: string } => ({ days: [{ day: 0, name: 'Forca', exercises: [{ id: 'barbellSquat', sets: 3, amount: [6, 8], rest: 90 }, { id: 'plank', sets: 3, amount: [40], rest: 60 }] }], plan: { phases }, started_on });

  it('counts from the Monday of the first week', () => {
    expect(weeksOf(plan.phases)).toBe(10);
    const at = (today: string) => { const now = planWeekOf({ phases: plan.phases }, '2027-01-13', today); return now === 'over' ? 'over' : now && [now.week, now.phase.kind, now.inPhase]; };
    expect(at('2027-01-13')).toEqual([1, 'muscle', 0]);
    expect(at('2027-01-18')).toEqual([2, 'muscle', 1]);
    expect(at('2027-02-08')).toEqual([5, 'easy', 0]);
    expect(at('2027-03-21')).toEqual([10, 'easy', 0]);
    expect(at('2027-03-22')).toBe('over');
    // A plan that begins later shows its first week.
    expect(at('2027-01-01')).toEqual([1, 'muscle', 0]);
    expect(planWeekOf({ phases: [], turns: true }, null, TODAY)).toBeNull();
  });
  it('changes the repetitions of the heavy lifts, the sets of all and the rest', () => {
    const [{ exercises }] = daysNow(own([newPhase('strength')]), stage());
    expect(exercises[0]).toMatchObject({ sets: 3, amount: [5, 6], rest: 120 });
    expect(exercises[1]).toMatchObject({ sets: 3, amount: [40] });
    expect(daysNow(own([newPhase('easy')]), stage())[0].exercises.map((e) => e.sets)).toEqual([2, 2]);
    // Over: the program as the member made it.
    expect(daysNow(own([newPhase('easy')], '2026-12-01'), stage())[0].exercises[0].sets).toBe(3);
  });
  it('never gives careful members few repetitions or more sets', () => {
    const senior = stage([], { ...arta, birth_year: 1950 });
    expect(daysNow(own([{ kind: 'strength', weeks: 1, sets: 1, reps: [5, 6] }]), senior)[0].exercises[0]).toMatchObject({ sets: 3, amount: [6, 8] });
  });
  it('gives a new weight for new repetitions', () => {
    // 60 kg x 12 is a maximum of about 84 kg, so 6 repetitions with two left are about 66 kg.
    const week = ownWeek(own([newPhase('strength')]), stage([did(3, 'barbellSquat', 60, [12, 12, 12])]), null);
    expect(week.workouts[0].exercises[0].plan.advice?.kg).toBe(65);
    // Once the sets have the new repetitions, the usual rules go on.
    expect(ownWeek(own([newPhase('strength')]), stage([did(3, 'barbellSquat', 65, [6, 6, 6])]), null).workouts[0].exercises[0].plan.advice).toBeUndefined();
  });
  it('reads only plans it knows', () => {
    expect(readPlan(null)).toBeNull();
    expect(readPlan({ phases: [{ kind: 'x', weeks: 1, sets: 0 }] })).toBeNull();
    expect(readPlan({ phases: [], turns: true })).toEqual({ phases: [], turns: true });
  });
});

describe('5×5', () => {
  const made = fiveByFive(stage(), null, { barbellSquat: 100 })!;
  it('starts light, and suits only members who may do its lifts', () => {
    expect(made.days.map((d) => d.exercises.map((e) => [e.id, e.sets, (e.rule as { start: number }).start]))[0]).toEqual([['barbellSquat', 5, 60], ['bench', 5, 20], ['barbellRow', 5, 30]]);
    expect(made.days[1].exercises.at(-1)).toMatchObject({ id: 'deadlift', sets: 1 });
    expect(fiveByFive(stage([], { ...arta, level: 'middle' }), null, {})!.days[1].exercises.at(-1)!.id).toBe('trapBarDeadlift');
    expect(fiveByFive(stage([], { ...arta, level: 'beginner' }), null, {})).toBeNull();
    expect(fiveByFive(stage([], { ...arta, place: 'home' }), null, {})).toBeNull();
    expect(fiveByFive(stage([], { ...arta, birth_year: 1950 }), null, {})).toBeNull();
  });
  it('takes turns from one week to the next', () => {
    const names = (...workouts: SavedWorkout[]) => ownWeek(made, stage(workouts), null).workouts.map((w) => w.name);
    expect(names()).toEqual(['5×5 A', '5×5 B', '5×5 A']);
    expect(names(did(5, 'bench', 40, [5], '5×5 A'))).toEqual(['5×5 B', '5×5 A', '5×5 B']);
    // This week's own workouts don't change the week.
    expect(names(did(1, 'bench', 40, [5], '5×5 B'), did(5, 'bench', 40, [5], '5×5 A'))).toEqual(['5×5 B', '5×5 A', '5×5 B']);
  });
  it('keeps the days of one workout the same', () => {
    expect(hasRepeats(made.days)).toBe(true);
    const less = made.days.map((d, i) => (i === 0 ? { ...d, exercises: d.exercises.slice(0, 2) } : d));
    expect(withSameNames(less, made.days).map((d) => d.exercises.length)).toEqual([2, 3, 2]);
  });
  it('has no serious remark', () => expect(reviewOwn(made.days, stage(), null).filter((r) => r.severity === 'high')).toEqual([]));
});

describe('powerlifting', () => {
  it('suggests attempts in steps of 2.5 kg that never go down', () => {
    expect(suggestedAttempts(200).map((a) => a.kg)).toEqual([180, 190, 200]);
    expect(suggestedAttempts(40).map((a) => a.kg)).toEqual([35, 37.5, 40]);
    const three = suggestedAttempts(200);
    expect(withAttempt(three, 0, { kg: 195 }).map((a) => a.kg)).toEqual([195, 197.5, 200]);
    expect(withAttempt(three, 1, { kg: 100 }).map((a) => a.kg)).toEqual([180, 182.5, 200]);
    const missed = withAttempt(three, 0, { good: false });
    expect(withAttempt(missed, 1, { kg: 180 }).map((a) => a.kg)).toEqual([180, 180, 200]);
  });
  it('has a total only with all three lifts', () => {
    expect(totalOf([100, 60, 120])).toBe(280);
    expect(totalOf([100, null, 120])).toBeNull();
    expect(totalOf([100, 0, 120])).toBeNull();
  });
  it('counts the plan back from the competition', () => {
    for (let weeks = 4; weeks <= 12; weeks++) {
      const phases = competitionPhases(weeks);
      expect(weeksOf(phases), String(weeks)).toBe(weeks);
      expect(phases.every((p) => p.weeks >= 1 && p.weeks <= 4), String(weeks)).toBe(true);
    }
    expect(weeksUntil(TODAY, '2027-01-17')).toBe(1);
    expect(competitionPlan(TODAY, '2027-01-30', 'deadlift')).toBeNull();
    const far = competitionPlan(TODAY, '2027-05-08', 'sumoDeadlift')!;
    expect([weeksOf(far.plan!.phases), far.started_on]).toEqual([12, '2027-02-15']);
    const last = planWeekOf(far.plan, far.started_on, '2027-05-08');
    expect(last).toMatchObject({ week: 12, phase: { kind: 'easy' } });
  });
  it('is only for advanced members in a gym, and has no serious remark', () => {
    expect(mayCompete(stage(), null, 'deadlift')).toBe(true);
    expect(mayCompete(stage([], { ...arta, level: 'middle' }), null, 'deadlift')).toBe(false);
    expect(mayCompete(stage([], { ...arta, place: 'home' }), null, 'deadlift')).toBe(false);
    expect(reviewOwn(competitionPlan(TODAY, '2027-04-10', 'deadlift')!.days, stage(), null).filter((r) => r.severity !== 'low')).toEqual([]);
  });
  it('raises the percentages up to the last heavy week', () => {
    const { days, plan, started_on } = competitionPlan('2027-01-11', '2027-04-03', 'deadlift')!;
    const squat = (week: number) => (daysNow({ days, plan, started_on }, stageOf(arta, null, { today: addDays(started_on, 7 * (week - 1)), workouts: [] }))[0].exercises[0]);
    const heavy = Array.from({ length: 12 }, (_, i) => squat(i + 1)).map((e: OwnExercise) => [(e.rule as { percent: number }).percent, e.amount[0], e.sets]);
    expect(heavy).toEqual([[70, 5, 4], [72.5, 5, 4], [75, 5, 4], [77.5, 5, 4], [65, 5, 3], [80, 3, 4], [82.5, 3, 4], [85, 3, 4], [87.5, 3, 4], [87.5, 2, 3], [92.5, 2, 3], [60, 2, 2]]);
  });
});

describe('exercises that the member added', () => {
  const row: MemberExercise = { id: 'mine-1', name: 'Tërheqje me litar', kind: 'weight', tool: 'machine', per_side: true, main: ['upper-back'], helping: ['biceps'], hidden: false };
  afterEach(() => setMemberExercises([]));
  it('work like the others, but only after the doctor agreed', () => {
    const day: OwnDay = { day: 0, name: '', exercises: [{ id: row.id, sets: 3, amount: [8, 10], rest: 60 }] };
    expect(readOwnDays([day])).toEqual([]);
    setMemberExercises([row, { ...row, id: 'mine-2', name: 'Mbajtje', kind: 'time', tool: null, main: ['abs'] }]);
    expect(readOwnDays([day])).toHaveLength(1);
    expect(suggestedDose('mine-1', stage()).amount).toHaveLength(2);
    expect(suggestedDose('mine-2', stage()).amount).toHaveLength(1);
    const { workouts: [workout] } = ownWeek({ days: [day] }, stage(), null);
    expect(workout.exercises[0]).toMatchObject({ name: row.name, main: ['upper-back'], plan: { kind: 'weight', perSide: true } });
    expect(() => reviewOwn([day], stage(), null)).not.toThrow();
    expect(mayAdd('mine-1', stage(), { needs_doctor: true, doctor_agreed: false } as never)).toBe(false);
  });
});
