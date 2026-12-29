import { describe, expect, it } from 'vitest';
import { goals, sports, toSport } from '../account/options';
import { bodyAreas } from '../data/bodyAreas';
import { en } from '../i18n/en';
import { musclesOf } from '../data/logging';
import { programWeekNumber } from './progress';
import { toolOf } from './weights';
import { readyNames, readyWorkouts } from '../data/readyWorkouts';
import { exerciseDetails } from '../data/exerciseDetails';
import { exercises } from '../data/exercises';
import { library } from '../data/library';
import { isExtra, placeOptions, plans, trainingDays, workouts, type DaysPerWeek } from '../data/plans';
import { aerobicsFigures } from '../data/aerobicsFigures';
import { figures, type Figure } from '../data/figures';
import { positionAt, repSeconds, timeForDepth, type Tempo } from './movement';
import { oneRepMax, workingWeight } from './oneRepMax';
import { VISITOR, mayUseReady, readyDose, readyLength, readyPlan, setsFor } from './readyWorkout';
import { exercisesFor, exercisesOfArea, searchExercises } from './search';
import { muscleLevels, setsPerMuscle, weeklyOverview } from './volume';

describe('weekly volume', () => {
  it('counts a full set for main muscles and half for helping muscles', () => {
    expect(setsPerMuscle([exercises.goblet, exercises.bridge])).toEqual({ quadriceps: 3, gluteal: 6, abs: 1.5, hamstring: 1.5 });
  });
  it('colors swimming muscles without counting sets', () => {
    expect(setsPerMuscle([exercises.free])).toEqual({});
    expect(muscleLevels([exercises.free], 6)).toMatchObject({ 'upper-back': 0.45, triceps: 0.225 });
  });
  it('lists all 11 tracked muscles, most sets first', () => {
    const rows = weeklyOverview([exercises.goblet]);
    expect(rows).toHaveLength(11);
    expect(rows[0].sets).toBe(3);
    expect(rows.at(-1)?.sets).toBe(0);
  });
});

describe('content', () => {
  it('has one workout for every training day', () => {
    for (const byDays of Object.values(plans))
      for (const [days, ids] of Object.entries(byDays)) {
        expect(ids).toHaveLength(Number(days));
        expect(trainingDays[Number(days) as DaysPerWeek]).toHaveLength(ids.length);
        ids.forEach((id) => expect(workouts[id].exercises.length).toBeGreaterThan(0));
      }
  });
  it('has unique slugs, and details only for exercises that exist', () => {
    const slugs = library.map((e) => e.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    Object.keys(exerciseDetails).forEach((slug) => expect(slugs).toContain(slug));
  });
});

describe('one-rep max', () => {
  it('uses the Epley formula', () => {
    expect(oneRepMax(60, 8)).toBeCloseTo(76);
    expect(oneRepMax(100, 1)).toBe(100);
    expect(workingWeight(76, 80)).toBe(60);
  });
  it('rejects input it cannot estimate from', () => {
    for (const [kg, reps] of [[0, 5], [501, 5], [60, 0], [60, 13], [60, 2.5], [NaN, 5]]) expect(oneRepMax(kg, reps)).toBeNull();
  });
});

describe('search', () => {
  it('ignores ë, letter case and outer spaces', () => {
    expect(searchExercises(library, ' TERHEQJE ').map((e) => e.name)).toContain('Tërheqje me shirit');
  });
  it('finds an exercise by its English name', () => {
    expect(searchExercises(library, 'deadlift').map((e) => e.slug)).toContain(exercises.dead.slug);
  });
  const found = (query: string) => searchExercises(library, query).map((e) => e.english);
  it.each(['tbar', 't bar', 'T-bar', 'T BAR ROW', 'tbarrow', 'tbar rows'])('finds the T-bar row by "%s"', (query) => {
    expect(found(query)).toEqual(['T-bar row']);
  });
  it('ignores hyphens, spaces and endings', () => {
    expect(found('pushups')).toEqual(found('push up'));
    expect(found('lat pull down')[0]).toBe('Lat pulldown');
    expect(found('supeve')).toContain('Overhead press');
  });
  it('forgives small mistakes, but only in words it does not know', () => {
    expect(found('dumbel curl')[0]).toBe('Dumbbell curl');
    expect(found('dedlift')).toEqual(found('deadlift'));
    expect(found('terhekje')).toEqual(found('tërheqje'));
    expect(found('row')).not.toContain('Narrow-stance squat');
    expect(found('xyzq')).toEqual([]);
  });
  it('finds by muscle, equipment and other words, in both languages', () => {
    expect(found('chest')[0]).toBe('Chest press machine');
    expect(found('ushtrime për gjoks')).toEqual(found('gjoks'));
    expect(found('biceps me kabllo')[0]).toBe('Cable curl');
    expect(found('sklek')[0]).toBe('Push-up');
    expect(found('aparat').sort()).toEqual(found('pajisje').sort());
    expect(found('pa pajisje')).toEqual(found('no equipment'));
    expect(found('pajisje')).not.toContain('Burpee');
  });
  it('puts the exercise with that name first', () => {
    for (const { id, name, english } of library) {
      expect(searchExercises(library, english)[0].id, english).toBe(id);
      expect(searchExercises(library, name)[0].id, name).toBe(id);
    }
  });
  it('has a part of the body for every exercise, and every part has exercises', () => {
    const parts = bodyAreas.map((area) => exercisesOfArea(library, area));
    expect(parts.filter((part) => part.length === 0)).toEqual([]);
    expect(library.filter((e) => !parts.some((part) => part.includes(e))).map((e) => e.name)).toEqual([]);
  });
  it('splits the exercises of a muscle into main and helping', () => {
    const slugs = (list: { slug: string }[]) => list.map((e) => e.slug);
    const { main, helping } = exercisesFor(library, 'triceps');
    expect(slugs(main)).toContain(exercises.tri.slug);
    expect(slugs(helping)).toContain(exercises.push.slug);
    expect(slugs(main).filter((slug) => slugs(helping).includes(slug))).toEqual([]);
  });
});

describe('moving figure', () => {
  const tempo: Tempo = { down: 3, hold: 1, up: 1, rest: 1 };
  it('goes down, holds, comes up and rests', () => {
    expect(repSeconds(tempo)).toBe(6);
    expect(positionAt(tempo, 0)).toEqual({ phase: 'down', depth: 0 });
    expect(positionAt(tempo, 3.5)).toEqual({ phase: 'hold', depth: 1 });
    expect(positionAt(tempo, 4.5)).toEqual({ phase: 'up', depth: 0.5 });
    expect(positionAt(tempo, 5.5)).toEqual({ phase: 'rest', depth: 0 });
  });
  it('finds the moment for a depth', () => {
    for (const d of [0, 0.3, 1]) expect(positionAt(tempo, timeForDepth(tempo, d)).depth).toBeCloseTo(d);
  });
  it('can pause on the way there', () => {
    const jump: Tempo = { down: 2, hold: 1, up: 1, rest: 1, stop: { at: 0.5, seconds: 3 } };
    expect(repSeconds(jump)).toBe(8);
    expect(positionAt(jump, 0.5)).toEqual({ phase: 'down', depth: 0.25 });
    expect(positionAt(jump, 3)).toEqual({ phase: 'hold', depth: 0.5 });
    expect(positionAt(jump, 4.5)).toEqual({ phase: 'up', depth: 0.75 });
    expect(positionAt(jump, 6.5)).toEqual({ phase: 'up', depth: 0.5 });
    expect(positionAt(jump, 7.5)).toEqual({ phase: 'rest', depth: 0 });
    for (const d of [0, 0.3, 0.5, 0.8, 1]) expect(positionAt(jump, timeForDepth(jump, d)).depth).toBeCloseTo(d);
  });
  it('has its pictures, and a point for every joint in every frame', async () => {
    for (const [id, { sheet, still, loadJoints }] of Object.entries({ ...figures, ...aerobicsFigures }) as [string, Figure][]) {
      expect(sheet, id).toBeTruthy();
      expect(still, id).toBeTruthy();
      const joints = await loadJoints();
      const last = Math.max(...joints.lines.flat(), ...joints.farLines.flat(), ...joints.arcs.flat());
      for (const frame of joints.frames) expect(frame.length).toBeGreaterThanOrEqual(2 * (last + 1));
    }
  });
});

describe('swimming', () => {
  it('is offered nowhere while it is hidden', () => {
    const offered = [sports, goals, placeOptions].flatMap((options) => options.map((o) => o.value as string));
    expect(offered).toHaveLength(5 + 4 + 2);
    expect(offered.filter((value) => value.startsWith('swim'))).toEqual([]);
    expect(bodyAreas.map((a) => a.id)).not.toContain('swimming');
    expect(library.filter((e) => e.group === 'swim')).toEqual([]);
    expect(toSport('swimming')).toBeNull();
  });
});

describe('ready workouts', () => {
  it('has a workout for every part of the body but swimming, with exercises that are in the library', () => {
    expect(Object.keys(readyWorkouts).sort()).toEqual([...bodyAreas.map((a) => a.id).filter((id) => id !== 'swimming'), 'all'].sort());
    for (const { home, gym } of Object.values(readyWorkouts)) for (const id of [...home, ...gym]) expect(library.map((e) => e.id)).toContain(id);
  });
  it('trains the part it is made for', () => {
    for (const area of bodyAreas.filter((a) => readyWorkouts[a.id])) {
      const ofArea = exercisesOfArea(library, area).map((e) => e.id);
      const { home, gym } = readyWorkouts[area.id];
      for (const ids of [home, gym]) expect(ids.filter((id) => ofArea.includes(id)).length, area.id).toBeGreaterThanOrEqual(3);
    }
  });
  it('takes between 14 and 36 minutes', () => {
    for (const { home, gym } of Object.values(readyWorkouts)) for (const ids of [home, gym]) {
      const doses = ids.map((id) => readyDose(id, VISITOR));
      expect(readyLength(doses, 2)).toBeGreaterThanOrEqual(14);
      expect(readyLength(doses, 3)).toBeLessThanOrEqual(36);
    }
  });
  it('gives beginners and older members the doses of the rules', () => {
    const beginner = { ...VISITOR, level: 'beginner' as const };
    expect(setsFor(beginner)).toBe(2);
    expect(readyDose('bodySquat', beginner).amount).toEqual([8, 12]);
    expect(readyDose('plank', beginner).amount).toEqual([20]);
    expect(readyDose('rdl', { ...VISITOR, senior: true })).toMatchObject({ amount: [10, 15], rest: 90 });
  });
  it('can be written down, on the right kind of weight', () => {
    for (const { home, gym } of Object.values(readyWorkouts)) for (const id of [...home, ...gym]) {
      expect(musclesOf(id), id).toBeDefined();
      const plan = readyPlan(id, id, readyDose(id, VISITOR), 3);
      expect(plan.kind === 'time', id).toBe(plan.range === undefined);
    }
    expect(toolOf('pecDeck')).toBe('machine');
    expect(toolOf('bentOverRearDeltFly')).toBe('dumbbell');
  });
  it('never counts as a day of the program, in both languages', () => {
    const extra = (performed_on: string, name: string) => ({ id: name, name, performed_on, minutes: 20, exercises: [] });
    for (const name of readyNames) for (const saved of [name, en[name]]) expect(isExtra(saved)).toBe(true);
    expect(isExtra('Trup i plotë A')).toBe(false);
    const workouts = [extra('2026-12-20', 'Trup i plotë A'), extra('2026-12-01', readyNames[0])];
    expect(programWeekNumber({ today: '2026-12-21', workouts }, '2026-12-01')).toBe(1);
  });
  it('is not for members whose health answers need care', () => {
    const healthy = { pregnancy: false, recent_birth: false, needs_doctor: false, sore_areas: [] } as unknown as Parameters<typeof mayUseReady>[0];
    expect(mayUseReady(null)).toBe(true);
    expect(mayUseReady(healthy)).toBe(true);
    for (const answer of [{ pregnancy: true }, { recent_birth: true }, { needs_doctor: true, doctor_agreed: true }, { sore_areas: ['knees'] }]) expect(mayUseReady({ ...healthy!, ...answer } as typeof healthy)).toBe(false);
  });
});
