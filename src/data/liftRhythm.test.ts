import { expect, it } from 'vitest';
import { figures } from './figures';
import { programExercises, type ProgramExerciseId } from './fitnessProgram';
import { firstHalves, halfAt, inRhythm, liftRhythm } from './liftRhythm';
import { programLogging } from './logging';
import { ownExtras } from './ownExtras';

/** Done with a weight, but fast, held, turning or walking. */
const without = [
  'kettlebellSwing', 'thrust', 'barbellThruster', 'wallBall', 'powerClean', 'cleanAndJerk', 'snatch', 'dumbbellCleanAndPress', 'pushPress', 'medicineBallSlam',
  'turkishGetUp', 'dumbbellWalkingLunge', 'weightedRussianTwist', 'landmineRotation', 'pallofPress',
];

it('decides for every exercise with a weight whether it has the rhythm', () => {
  const program = (Object.keys(programExercises) as ProgramExerciseId[]).filter((id) => { const { kind, optionalWeight } = programLogging(id); return kind === 'weight' && !optionalWeight; });
  const own = Object.keys(ownExtras).filter((id) => ownExtras[id].kind === 'weight');
  expect([...program, ...own].filter((id) => !(id in firstHalves) && !without.includes(id))).toEqual([]);
  expect(without.filter((id) => id in firstHalves)).toEqual([]);
});

it('moves every one of these figures in the rhythm that the words say', () => {
  for (const [id, first] of Object.entries(firstHalves)) {
    const figure = figures[id];
    expect(figure?.first, id).toBe(first);
    const { down, up } = figure!.tempo;
    const [lift, lower] = first === 'lift' ? [down, up] : [up, down];
    expect(lift, id).toBeGreaterThanOrEqual(liftRhythm.lift[0]);
    expect(lift, id).toBeLessThanOrEqual(liftRhythm.lift[1]);
    expect(lower, id).toBeGreaterThanOrEqual(liftRhythm.lower[0]);
    expect(lower, id).toBeLessThanOrEqual(liftRhythm.lower[1]);
  }
});

it('leaves the figures without a weight as they are', () => {
  expect(figures.bodySquat!.first).toBeUndefined();
  expect(figures.bodySquat!.tempo.down).toBe(2.4);
});

it('knows which half it is, also in the pause after it', () => {
  expect(['down', 'hold', 'up', 'rest'].map((phase) => halfAt(phase as 'down', 'lower'))).toEqual(['lower', 'lower', 'lift', 'lift']);
  expect(['down', 'hold', 'up', 'rest'].map((phase) => halfAt(phase as 'down', 'lift'))).toEqual(['lift', 'lift', 'lower', 'lower']);
  expect(inRhythm({ down: 2.4, hold: 0.4, up: 1.3, rest: 0.6 }, 'lower')).toEqual({ down: 3, hold: 0.4, up: 1.3, rest: 0.6 });
});
