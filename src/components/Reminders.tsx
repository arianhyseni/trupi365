import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { useSubmit } from '../account/useSubmit';
import { useUserId } from '../account/useUserId';
import { weekdays } from '../data/plans';
import { formatDate, todayIso, weekdayOf } from '../lib/date';
import { isTime, keepReminder, keepTraining, nextReminder, readReminder, readTraining } from '../lib/reminders';
import { toast } from '../lib/toast';
import { t } from '../i18n';
import { Field, FormError } from './FormParts';
import { Icon } from './Icon';

// Only in the phone app. The part that talks to the phone loads on its own, so the website never gets it.
const phone = () => (import.meta.env.MODE === 'app' ? import('../lib/phoneReminders') : Promise.reject(new Error('Only in the app')));

const USUAL = '18:00';

/** Says on the profile which time is chosen. */
export function reminderText(userId: string): string {
  const choice = readReminder(userId);
  return isTime(choice) ? choice : t('Fikur').toLowerCase();
}

/** When the next reminder comes, or why there is none. It follows the time while the member changes it. */
function nextText(time: string): string {
  const training = readTraining();
  if (!training) return t('Hape një herë "Java ime", që telefoni t’i dijë ditët e tua.');
  const now = new Date();
  const day = nextReminder(training, time, now);
  if (!day) return t('Nuk ka asnjë ditë stërvitjeje për të kujtuar.');
  return day === todayIso(now)
    ? t('Kujtesa e radhës: sot, rreth orës {time}.', { time })
    : t('Kujtesa e radhës: {day}, {date}, rreth orës {time}.', { day: weekdays[weekdayOf(day)].toLowerCase(), date: formatDate(day), time });
}

/** The time of the reminders, in a window on the profile. */
export function ReminderForm({ close }: { close: () => void }) {
  const userId = useUserId();
  const [before, setBefore] = useState(readReminder(userId));
  const [time, setTime] = useState(isTime(before) ? before : USUAL);
  const [refused, setRefused] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  /** Runs only when the phone allows notifications. */
  const allowed = async (action: (app: Awaited<ReturnType<typeof phone>>) => Promise<void>) => {
    setDone(null);
    const app = await phone();
    const may = await app.mayRemind();
    setRefused(!may);
    if (may) await action(app);
  };
  // The window stays open, so the member reads when the first reminder comes.
  const save = useSubmit(() => allowed(async ({ planReminders }) => {
    keepReminder(userId, time);
    await planReminders(userId);
    setBefore(time);
    setDone(t('U ruajt.'));
  }));
  const test = useSubmit(() => allowed(async ({ sendTest }) => {
    await sendTest();
    setDone(t('Prova u dërgua. Shiko njoftimet e telefonit.'));
  }));
  const turnOff = useSubmit(async () => {
    keepReminder(userId, 'off');
    await (await phone()).planReminders(userId);
    close();
    toast({ look: 'saved', title: t('Kujtesa u fik') });
  });
  const busy = save.busy || test.busy || turnOff.busy;
  return (
    <form className="form" onSubmit={(event) => { event.preventDefault(); if (isTime(time)) void save.submit(); }}>
      <p>{t('Telefoni të kujton në ditët e tua të stërvitjes, rreth kësaj ore. Nëse e ke bërë stërvitjen, nuk të shqetëson.')}</p>
      <Field label={t('Ora')} type="time" required value={time} onChange={(event) => { setTime(event.target.value); setDone(null); }} />
      {isTime(time) && <p><b>{nextText(time)}</b></p>}
      <p className="muted">{t('Mund të vijë deri në një orë më vonë, ose edhe më vonë kur telefoni kursen baterinë.')}</p>
      <p role="status">{done}</p>
      <FormError message={refused ? t('Telefoni nuk i lejon njoftimet e Trupi365. Lejoji te cilësimet e telefonit, te aplikacioni Trupi365, pastaj provo përsëri.') : (done ? null : save.error || test.error || turnOff.error)} />
      <div className="form__buttons">
        <button type="submit" className="button button--accent" disabled={busy}>{save.busy ? t('Po ruhet…') : isTime(before) ? t('Ruaj') : t('Ndize kujtesën')}</button>
        <button type="button" className="button button--quiet" disabled={busy} onClick={() => test.submit()}>{t('Dërgo një provë')}</button>
        {isTime(before) && <button type="button" className="button button--quiet" disabled={busy} onClick={() => turnOff.submit()}>{t('Fike')}</button>}
      </div>
    </form>
  );
}

/** On "Java ime": plans the reminders after every look at the week, and offers them once to who has not chosen yet. */
export function Reminders({ days, trained, week, left }: { days: number[]; trained: string[] | undefined; week: string; left: string[] }) {
  const userId = useAuth().user?.id;
  const navigate = useNavigate();
  const [hidden, setHidden] = useState(false);
  const plan = trained && JSON.stringify({ days, trained: trained.slice(0, 60), week, left });
  useEffect(() => {
    if (!userId || !plan) return;
    keepTraining(JSON.parse(plan));
    phone().then(({ planReminders }) => planReminders(userId)).catch(() => {});
  }, [userId, plan]);

  if (!userId || !plan || hidden || readReminder(userId) !== null) return null;
  return (
    <div className="reminder-offer">
      <Icon name="calendar" />
      <p><b>{t('Të të kujtojmë ditët e stërvitjes?')}</b> {t('Orën e zgjedh vetë.')}</p>
      <div className="form__buttons">
        <button type="button" className="button button--white button--small" onClick={() => navigate('/profili#kujtesa')}>{t('Zgjidh orën')}</button>
        <button type="button" className="button button--quiet button--small" onClick={() => { keepReminder(userId, 'off'); setHidden(true); }}>{t('Jo, faleminderit')}</button>
      </div>
    </div>
  );
}
