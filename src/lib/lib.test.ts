import { describe, expect, it } from 'vitest';
import { bodyAreas } from '../data/bodyAreas';
import { readyWorkouts } from '../data/readyWorkouts';
import { exerciseDetails } from '../data/exerciseDetails';
import { exercises } from '../data/exercises';
import { library } from '../data/library';
import { plans, trainingDays, workouts, type DaysPerWeek } from '../data/plans';
import { aerobicsFigures } from '../data/aerobicsFigures';
import { figures, type Figure } from '../data/figures';
import { positionAt, repSeconds, timeForDepth, type Tempo } from './movement';
import { oneRepMax, workingWeight } from './oneRepMax';
import { mayUseReady, readyDose, readyLength } from './readyWorkout';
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
      const doses = ids.map((id) => readyDose(id, false));
      expect(readyLength(doses, 2)).toBeGreaterThanOrEqual(14);
      expect(readyLength(doses, 3)).toBeLessThanOrEqual(36);
    }
  });
  it('is not for members whose health answers need care', () => {
    const healthy = { pregnancy: false, recent_birth: false, needs_doctor: false, sore_areas: [] } as unknown as Parameters<typeof mayUseReady>[0];
    expect(mayUseReady(null)).toBe(true);
    expect(mayUseReady(healthy)).toBe(true);
    for (const answer of [{ pregnancy: true }, { recent_birth: true }, { needs_doctor: true, doctor_agreed: true }, { sore_areas: ['knees'] }]) expect(mayUseReady({ ...healthy!, ...answer } as typeof healthy)).toBe(false);
  });
});
