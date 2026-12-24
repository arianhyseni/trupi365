import { describe, expect, it } from 'vitest';
import { exerciseDetails } from '../data/exerciseDetails';
import { exerciseList } from '../data/exercises';
import { plans, trainingDays, workouts, type DaysPerWeek } from '../data/plans';
import { oneRepMax, workingWeight } from './oneRepMax';
import { searchExercises } from './search';
import { depthAt, squatPose, timeForDepth } from './squat';
import { muscleLevels, setsPerMuscle, weeklyOverview } from './volume';

describe('weekly volume', () => {
  it('counts a full set for main muscles and half for helping muscles', () => {
    expect(setsPerMuscle(['goblet', 'bridge'])).toEqual({ quadriceps: 3, gluteal: 6, abs: 1.5, hamstring: 1.5 });
  });
  it('colors swimming muscles without counting sets', () => {
    expect(setsPerMuscle(['free'])).toEqual({});
    expect(muscleLevels(['free'], 6)).toMatchObject({ 'upper-back': 0.45, triceps: 0.225 });
  });
  it('lists all 11 tracked muscles, most sets first', () => {
    const rows = weeklyOverview(['goblet']);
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
    const slugs = exerciseList.map((e) => e.slug);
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
    expect(searchExercises(exerciseList, ' TERHEQJE ', 'all').map((e) => e.name)).toContain('Tërheqje me shirit');
  });
  it('combines the text with the group', () => {
    const found = searchExercises(exerciseList, 'supet', 'swim');
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((e) => e.group === 'swim')).toBe(true);
  });
});

describe('squat drawing', () => {
  it('goes from standing to the designed bottom angles', () => {
    expect(depthAt(0)).toBe(0);
    expect(depthAt(3.5)).toBe(1);
    expect(squatPose(1)).toMatchObject({ kneeAngle: 76, hipAngle: 78 });
  });
  it('finds the moment for a depth', () => {
    for (const d of [0, 0.3, 1]) expect(depthAt(timeForDepth(d))).toBeCloseTo(d);
  });
});
