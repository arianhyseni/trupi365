import { expect, it, vi } from 'vitest';

const schedule = vi.hoisted(() => vi.fn());
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { createChannel: vi.fn(), schedule, getPending: async () => ({ notifications: [] }) } }));

import { sendTest, trainedOn } from './phoneReminders';

it('sends the test without asking for exact alarms', async () => {
  await sendTest();
  expect(schedule.mock.calls[0][0].notifications).toMatchObject([{ isExactNotification: false }]);
});

it('moves the words for days away after a workout, one notification a day', async () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 28, 9), toFake: ['Date'] });
  const kept = new Map([['trupi365:kujtesa-ditet', JSON.stringify({ days: [0], trained: ['2026-12-21'], time: '18:00' })]]);
  vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) });
  schedule.mockClear();
  await trainedOn('2026-12-28');
  const all = schedule.mock.calls[0][0].notifications as { id: number; title: string }[];
  expect(all.filter((n) => n.title === 'Stërvitja të pret').map((n) => n.id)).toEqual([20270104, 20270111]);
  expect(new Set(all.map((n) => n.id)).size).toBe(all.length);
  expect(all.some((n) => n.id === 20261228)).toBe(false);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
