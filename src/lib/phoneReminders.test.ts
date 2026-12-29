import { expect, it, vi } from 'vitest';

const schedule = vi.hoisted(() => vi.fn());
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { createChannel: vi.fn(), schedule } }));

import { sendTest } from './phoneReminders';

it('sends the test without asking for exact alarms', async () => {
  await sendTest();
  expect(schedule.mock.calls[0][0].notifications).toMatchObject([{ isExactNotification: false }]);
});
