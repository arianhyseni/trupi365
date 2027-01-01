import { LocalNotifications } from '@capacitor/local-notifications';
import { partsOf } from './date';
import { t } from '../i18n';
import { awayDays, isTime, keepTraining, readReminder, readTraining, reminderDays, type Training } from './reminders';

// The reminders of the phone app. Only that build loads this file.

const CHANNEL = 'stervitja';

/** Every day has its own number, such as 20261228. */
const idOf = (day: string) => Number(day.replaceAll('-', ''));

/** Asks the member once. After a no, only the settings of the phone can change it. */
export const mayRemind = async () => (await LocalNotifications.requestPermissions()).display === 'granted';

export async function clearReminders() {
  const { notifications } = await LocalNotifications.getPending();
  if (notifications.length) await LocalNotifications.cancel({ notifications: notifications.map(({ id }) => ({ id })) });
}

const openChannel = () => LocalNotifications.createChannel({ id: CHANNEL, name: t('Kujtesa për stërvitje'), importance: 3 });

/** Shows a notification at once, so the member sees that the phone lets them through. */
export async function sendTest() {
  await openChannel();
  // Without isExactNotification: false the plugin first opens the phone's settings for exact alarms, where the member can change nothing.
  await LocalNotifications.schedule({ notifications: [{ id: 1, channelId: CHANNEL, isExactNotification: false, title: t('Kjo është një provë'), body: t('Kështu do të vijë kujtesa në ditët e tua të stërvitjes.') }] });
}

/** Plans all reminders again, from what the member chose and what they already trained. */
async function plan(userId: string) {
  await clearReminders();
  const time = readReminder(userId);
  const training = readTraining();
  const may = isTime(time) && (await LocalNotifications.checkPermissions()).display === 'granted';
  if (!training) return;
  const planned = { ...training, time: may ? time : undefined };
  keepTraining(planned);
  await schedule(planned);
}

/** Sets the reminders of the training days, and the two words after 7 and 14 days away. On such a day there is only one of them. */
async function schedule(training: Training) {
  const { time } = training;
  if (!time) return;
  await openChannel();
  const now = new Date();
  const away = awayDays(training, time, now);
  const all = [
    ...away.map(({ day, away: days }) => ({ day, title: t('Stërvitja të pret'), body: days === 7 ? t('Kthehu kur të duash. Nisim lehtë.') : t('Kthehu kur të duash. Java e parë është e lehtë.') })),
    ...reminderDays(training, time, now).filter((day) => !away.some((a) => a.day === day)).map((day) => ({ day, title: t('Sot është ditë stërvitjeje'), body: t('Plani yt është gati. Hape dhe fillo kur të duash.') })),
  ];
  const [hour, minute] = time.split(':').map(Number);
  const notifications = all.map(({ day, title, body }) => {
    const { year, month, day: date } = partsOf(day);
    return {
      id: idOf(day), channelId: CHANNEL, title, body,
      // An exact alarm needs a permission that only alarm clocks should ask for. Without it Android may bring the reminder up to an hour late, and the profile says so.
      isExactNotification: false, schedule: { at: new Date(year, month, date, hour, minute), allowWhileIdle: true },
    };
  });
  if (notifications.length) await LocalNotifications.schedule({ notifications });
}

let planning = Promise.resolve();
/** One at a time, so two plans never mix. */
export const planReminders = (userId: string) => (planning = planning.then(() => plan(userId)).catch(() => {}));

/** Plans again once a day has a workout, without waiting for the next look at the week. */
export const trainedOn = (day: string) => (planning = planning.then(async () => {
  const training = readTraining();
  if (!training) return;
  const planned = { ...training, trained: [...training.trained, day] };
  keepTraining(planned);
  await clearReminders();
  await schedule(planned);
}).catch(() => {}));

/** A tap on a reminder opens the week. */
export const onReminderTap = (open: () => void) => LocalNotifications.addListener('localNotificationActionPerformed', open);
