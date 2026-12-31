import { describe, expect, it } from 'vitest';
import { soreAreas } from '../account/options';
import { stretchCount, stretchMoves, warmUpMoves, type Day, type GuideMove } from '../data/warmUpCoolDown';
import { coolDownFor, coolDownTimeline, dayOf, warmUpTimeline } from './guide';

const days: Day[] = ['legs', 'upper', 'whole'];
const well = { sore: [], senior: false };
const names = (segments: { id?: string }[]) => [...new Set(segments.map((s) => s.id))];
const seconds = (segments: { seconds: number }[]) => segments.reduce((sum, s) => sum + s.seconds, 0);
const all: Record<string, GuideMove> = { ...warmUpMoves, ...stretchMoves };
const everySore = Array.from({ length: 2 ** soreAreas.length }, (_, n) => soreAreas.filter((_, i) => n & (1 << i)).map((a) => a.value));

describe('warm-up and cool-down', () => {
  it('are as long as they say and leave out what pain and age rule out', () => {
    const problems: string[] = [];
    for (const day of days) for (const senior of [false, true]) for (const sore of everySore) {
      const lists = [
        ...[2, 3, 4, 5].map((m) => [m, warmUpTimeline(m, day, { sore, senior }, false)] as const),
        ...Object.keys(stretchCount).map((m) => coolDownFor(Number(m), senior)).map((m) => [m, coolDownTimeline(m, day, { sore, senior })] as const),
      ];
      for (const [minutes, segments] of lists) {
        const about = `${day} ${minutes} ${senior} ${sore}`;
        if (seconds(segments) !== minutes * 60 || segments.some((s) => !(s.seconds > 0))) problems.push(`time: ${about}`);
        if (segments.some((s) => all[s.id!]?.avoid.some((a) => sore.includes(a)))) problems.push(`pain: ${about}`);
        if (senior && segments.some((s) => all[s.id!]?.notForSeniors)) problems.push(`age: ${about}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('take the moves in the approved order', () => {
    expect(names(warmUpTimeline(4, 'legs', well, false))).toEqual(['march', 'stepTouch', 'halfSquat', 'hipHinge', 'legCurlStep', 'legSwing']);
    expect(names(warmUpTimeline(5, 'upper', well, true)).slice(2)).toEqual(['armCircles', 'wallPushUp', 'armOpening', 'trunkRotation', 'halfSquat', 'hipHinge']);
    expect(names(coolDownTimeline(3, 'upper', well))).toEqual(['march', 'stretchChest', 'stretchBack', 'stretchShoulder']);
    expect(names(coolDownTimeline(5, 'legs', { sore: ['knees'], senior: false }))).toEqual(['march', 'stretchHamstring', 'stretchGluteal', 'stretchCalf', 'stretchChest', 'stretchBack', 'stretchShoulder']);
  });

  it('show the other side of the body for the second half', () => {
    const [first, second] = coolDownTimeline(1, 'legs', well).slice(1);
    expect([first.otherSide, second.otherSide]).toEqual([undefined, true]);
    const circles = warmUpTimeline(3, 'upper', well, false).filter((s) => s.id === 'armCircles');
    expect(circles.map((s) => s.figure)).toEqual([undefined, 'armCirclesBack']);
  });

  it('hold each side 20 seconds, and 30 from 65', () => {
    const calves = (senior: boolean) => coolDownTimeline(5, 'legs', { sore: [], senior }).filter((s) => s.id === 'stretchCalf').map((s) => s.seconds);
    expect(calves(false)).toEqual([20, 20]);
    expect(calves(true)).toEqual([30, 30]);
    expect(coolDownFor(1, true)).toBe(2);
  });

  it('know the half of the body that a workout trains', () => {
    const sets = [1, 2, 3];
    expect(dayOf([{ id: 'barbellSquat', sets }, { id: 'rdl', sets }, { id: 'plank', sets }])).toBe('legs');
    expect(dayOf([{ id: 'bench', sets }, { id: 'latPulldown', sets }])).toBe('upper');
    expect(dayOf([{ id: 'bench', sets }, { id: 'barbellSquat', sets }])).toBe('whole');
    expect(dayOf([])).toBe('whole');
  });
});
