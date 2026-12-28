import { describe, expect, it } from 'vitest';
import { levels, minuteOptions, goals, soreAreas, type Profile, type SavedHealth, type SoreArea } from '../account/options';
import { pushKinds, type PushStart } from '../data/startTest';
import { dayOptions, placeOptions } from '../data/plans';
import { buildFunctionalProgram, type FunctionalProgram } from './functional';
import { buildHiitProgram } from './hiit';
import { buildFitnessProgram, type Program } from './program';
import { isTestDue, levelsOf, outcomeOf, pushStartOf, testChoice, waistOf, type TestResult } from './startTest';

const today = '2026-12-27';
const arta: Profile = {
  member_number: 7, first_name: 'Arta', avatar: null, sex: 'f', birth_year: 1992, height_cm: 168, weight_kg: 64, sport: 'fitness', goal: 'muscle', target_date: null, target_weight_kg: null, level: 'middle',
  trained_lately: true, program_from: '2026-12-01', place: 'home', equipment: [], days_per_week: 3, training_days: null, split: null, minutes: 45, jumps: false, program_edits: [], push_start: null,
};
const answers = (change: Partial<SavedHealth> = {}): SavedHealth => ({
  heart_condition: false, chest_pain: false, dizziness: false, joint_problem: false, heart_medicine: false, pregnancy: false, recent_birth: false, other_reason: false,
  questions_version: 2, sore_areas: [], needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, ...change,
});
const nothing: TestResult = { taken_on: today, push_kind: null, push_count: null, chair_count: null, plank_seconds: null, waist_cm: null, pulse: null };

describe('testChoice', () => {
  const choice = (change: Partial<Profile> = {}, health: SavedHealth | null = answers(), easy = false) => testChoice({ ...arta, ...change }, health, easy, today);
  const parts = (...sore_areas: SoreArea[]) => { const c = choice({}, answers({ sore_areas })); return c.status === 'ready' ? c.parts : c.status; };

  it('gives a healthy member every test', () => expect(parts()).toEqual(['push', 'chair', 'plank', 'waist', 'step']));

  it('asks for missing answers first', () => {
    expect(choice({}, null)).toEqual({ status: 'questions' });
    expect(choice({}, answers({ questions_version: 1 }))).toEqual({ status: 'questions' });
    expect(choice({ birth_year: null })).toEqual({ status: 'questions' });
    expect(choice({ trained_lately: null })).toEqual({ status: 'questions' });
  });

  it('gives no test in pregnancy, after a birth or with a health warning, also after the yes of a doctor', () => {
    for (const change of [{ pregnancy: true }, { recent_birth: true }, { needs_doctor: true }, { needs_doctor: true, doctor_agreed: true }]) expect(choice({}, answers(change)).status).toBe('doctor');
  });

  it('waits for the end of the easy weeks', () => expect(choice({}, answers(), true)).toEqual({ status: 'later' }));

  it('leaves out what loads a painful area', () => {
    expect(parts('knees')).toEqual(['plank', 'waist']);
    expect(parts('hips')).toEqual(['push', 'plank', 'waist']);
    expect(parts('ankles')).toEqual(['push', 'chair', 'plank', 'waist']);
    expect(parts('wrists')).toEqual(['chair', 'plank', 'waist', 'step']);
    expect(parts('back')).toEqual(['chair', 'waist', 'step']);
    expect(parts('back', 'knees')).toBe('pain');
  });

  it('gives only chair stands and the waist from 65', () => expect(choice({ birth_year: 1961 })).toEqual({ status: 'ready', parts: ['chair', 'waist'] }));
  it('does not measure the waist of someone very heavy', () => expect(choice({ weight_kg: 110 })).toEqual({ status: 'ready', parts: ['push', 'chair', 'plank', 'step'] }));
});

it('is due without a test, and again after four weeks', () => {
  expect(isTestDue(null, today)).toBe(true);
  expect(isTestDue('2026-11-30', today)).toBe(false);
  expect(isTestDue('2026-11-29', today)).toBe(true);
});

describe('levels', () => {
  const push = (push_kind: TestResult['push_kind'], push_count: number, sex: 'm' | 'f', age: number) => levelsOf({ ...nothing, push_kind, push_count }, sex, age).push;
  it('reads push-ups by age and sex', () => {
    expect([18, 20, 34, 45, 55, 62].map((age) => [push('full', 17, 'm', age), push('knee', 17, 'f', age)])).toEqual([
      ['beginner', 'beginner'], ['beginner', 'middle'], ['middle', 'middle'], ['middle', 'middle'], ['middle', 'middle'], ['middle', 'advanced'],
    ]);
    expect([push('full', 35, 'm', 29), push('full', 36, 'm', 29), push('full', 30, 'm', 30)]).toEqual(['middle', 'advanced', 'advanced']);
    expect([push('knee', 60, 'm', 30), push('wall', 60, 'f', 30), push('incline', 60, 'm', 30), push('full', 13, 'f', 30)]).toEqual(['beginner', 'beginner', 'beginner', 'middle']);
  });
  it('reads chair stands and the plank', () => {
    const of = (chair_count: number, plank_seconds: number, sex: 'm' | 'f', age: number) => Object.values(levelsOf({ ...nothing, chair_count, plank_seconds }, sex, age));
    expect(of(19, 59, 'f', 59)).toEqual(['beginner', 'beginner']);
    expect(of(20, 60, 'f', 59)).toEqual(['middle', 'middle']);
    expect(of(30, 120, 'f', 59)).toEqual(['advanced', 'advanced']);
    expect(of(18, 119, 'f', 60)).toEqual(['advanced', 'middle']);
    expect(of(18, 119, 'm', 64)).toEqual(['middle', 'middle']);
  });
});

describe('outcomeOf', () => {
  const outcome = (result: Partial<TestResult>, change: Partial<Profile> = {}, age = 34) => outcomeOf({ ...nothing, ...result }, { ...arta, ...change }, age);

  it('follows the two examples of the approved draft', () => {
    const her: Partial<TestResult> = { push_kind: 'knee', push_count: 16, chair_count: 24, plank_seconds: 45 };
    expect(outcome(her)).toEqual({ tested: 'middle', level: 'middle', offer: null });
    expect(pushStartOf({ ...nothing, ...her })).toBe('knee');
    const his: Partial<TestResult> = { push_kind: 'full', push_count: 24, chair_count: 28, plank_seconds: 90 };
    expect(outcome(his, { sex: 'm', place: 'gym', level: 'advanced' }, 28)).toEqual({ tested: 'middle', level: 'middle', offer: null });
  });

  it('takes the lower one of two, and with one test only goes down', () => {
    expect(outcome({ chair_count: 35, plank_seconds: 30 })).toMatchObject({ tested: 'beginner', level: 'beginner' });
    expect(outcome({ plank_seconds: 30 })).toMatchObject({ level: 'beginner' });
    expect(outcome({ plank_seconds: 120 }, { level: 'beginner' })).toEqual({ tested: 'advanced', level: 'beginner', offer: null });
  });

  it('offers a beginner at home the next level, never more, and nothing in the gym', () => {
    const strong = { push_kind: 'full', push_count: 50, chair_count: 40, plank_seconds: 120 } as const;
    expect(outcome(strong, { level: 'beginner' })).toEqual({ tested: 'advanced', level: 'beginner', offer: 'middle' });
    expect(outcome(strong, { level: 'beginner', place: 'gym' }).offer).toBe(null);
    expect(outcome(strong)).toEqual({ tested: 'advanced', level: 'middle', offer: null });
  });

  it('changes nothing without a test for the level', () => expect(outcome({ waist_cm: 80, pulse: 90 })).toEqual({ tested: null, level: 'middle', offer: null }));

  it('from 65 only looks at the lowest number for the age', () => {
    expect(outcome({ chair_count: 10 }, {}, 65).level).toBe('beginner');
    expect(outcome({ chair_count: 11 }, {}, 65).level).toBe('middle');
    expect(outcome({ chair_count: 4 }, {}, 92).level).toBe('middle');
    expect(outcome({ chair_count: 60 }, { level: 'beginner' }, 65)).toEqual({ tested: null, level: 'beginner', offer: null });
  });
});

it('chooses the push-up to start with', () => {
  const start = (push_kind: TestResult['push_kind'], push_count: number) => pushStartOf({ push_kind, push_count });
  expect([start('wall', 50), start('incline', 50), start('knee', 4), start('knee', 5), start('full', 7), start('full', 8)]).toEqual(['wall', 'wall', 'wall', 'knee', 'knee', 'full']);
  expect(pushStartOf(nothing)).toBe(null);
});

it('compares the waist with the height', () => {
  expect(waistOf(83.9, arta)).toEqual({ ratio: 0.49, risk: 'good' });
  expect(waistOf(84, arta)).toEqual({ ratio: 0.5, risk: 'raised' });
  expect(waistOf(100.8, arta)).toEqual({ ratio: 0.6, risk: 'high' });
  expect([waistOf(null, arta), waistOf(84, { ...arta, height_cm: null }), waistOf(120, { ...arta, weight_kg: 110 })]).toEqual([null, null, null]);
});

describe('push_start in the program', () => {
  const easiest: Record<PushStart, string[]> = { wall: ['wallPushUp'], knee: ['wallPushUp', 'kneePushUp', 'inclinePushUp'], full: ['wallPushUp', 'kneePushUp', 'inclinePushUp', 'pushUp', 'wideGripPushUp', 'declinePushUp'] };
  const training = { today, workouts: [] };
  /** The number of exercises in each workout. A few with pain and little time have only two. */
  const countsOf = (program: Program | FunctionalProgram) => (program.status === 'ready' ? program.workouts.map((w) => ('items' in w ? w.items : w.round).length) : []);
  const ids = (program: Program) => (program.status === 'ready' ? program.workouts.map((w) => w.items.map((i) => i.id as string)) : []);
  function* members(): Generator<Profile> {
    let n = 0;
    for (const { value: goal } of goals) for (const { value: level } of levels) for (const { value: place } of placeOptions) for (const equipment of place === 'home' ? [[], ['dumbbells'], ['bands'], ['chair']] as Profile['equipment'][] : [[]])
      for (const { value: days_per_week } of dayOptions) for (const { value: minutes } of minuteOptions) yield { ...arta, member_number: ++n, birth_year: [1995, 1980, 1955][n % 3], goal, level, place, equipment, days_per_week, minutes };
  }
  const sore: SoreArea[][] = [[], ...soreAreas.map((a) => [a.value])];

  it('never gives a harder push-up than the test showed, and never costs a member their program', () => {
    const problems: string[] = [];
    // Each member takes a third of the painful areas in turn, to keep this test short.
    for (const profile of members()) for (const areas of sore.filter((_, i) => (i + profile.member_number) % 3 === 0)) {
      const health = answers({ sore_areas: areas });
      for (const [name, buildIt] of [['fitness', buildFitnessProgram], ['functional', buildFunctionalProgram]] as const) {
        const before = buildIt(profile, health, training);
        const fewest = Math.min(3, ...countsOf(before));
        for (const push_start of ['wall', 'knee', 'full'] as const) {
          const program = buildIt({ ...profile, push_start }, health, training);
          if (program.status !== before.status) problems.push(`${name} ${push_start} ${areas} ${program.status}: ${JSON.stringify(profile)}`);
          if (program.status !== 'ready') continue;
          for (const workout of program.workouts) {
            const items = 'items' in workout ? workout.items : workout.round;
            if (items.length < fewest) problems.push(`${name} short ${push_start} ${areas}: ${JSON.stringify(profile)}`);
            for (const { id } of 'items' in workout ? items : [...items, ...workout.strength]) if (easiest.full.includes(id) && !easiest[push_start].includes(id)) problems.push(`${name} ${id} for ${push_start}`);
          }
        }
      }
    }
    expect(problems.length, problems.slice(0, 8).join('\n')).toBe(0);
  });

  it('gives full push-ups to a beginner who showed them, but not in the easy weeks', () => {
    const profile: Profile = { ...arta, level: 'beginner', member_number: 0, push_start: 'full' };
    expect(ids(buildFitnessProgram(profile, answers(), training)).flat()).toContain('pushUp');
    const easy: Profile = { ...profile, trained_lately: false, program_from: today };
    expect(ids(buildFitnessProgram(easy, answers(), training)).flat()).not.toContain('pushUp');
    expect(ids(buildFitnessProgram(profile, answers({ needs_doctor: true, doctor_agreed: true, doctor_agreed_on: '2026-12-20' }), training)).flat()).not.toContain('pushUp');
  });

  it('decides the push-up of a HIIT class', () => {
    const moves = (change: Partial<Profile>) => {
      const found = new Set<string>();
      for (let member_number = 0; member_number < 40; member_number++) {
        const program = buildHiitProgram({ ...arta, sport: 'hiit', member_number, ...change }, answers(), training);
        if (program.status === 'ready') for (const id of program.class.rounds.flat()) found.add(id);
      }
      return ['pushUp', 'kneePushUp'].filter((id) => found.has(id));
    };
    expect(moves({ level: 'middle' })).toEqual(['pushUp']);
    expect(moves({ level: 'middle', push_start: 'knee' })).toEqual(['kneePushUp']);
    expect(moves({ level: 'beginner', push_start: 'full' })).toEqual(['pushUp']);
  });
});

it('knows every kind of push-up', () => expect(pushKinds.map((k) => pushStartOf({ push_kind: k, push_count: 20 }))).toEqual(['wall', 'wall', 'knee', 'full']));
