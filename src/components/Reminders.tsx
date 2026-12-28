import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { useSubmit } from '../account/useSubmit';
import { useUserId } from '../account/useUserId';
import { isTime, keepReminder, keepTraining, readReminder } from '../lib/reminders';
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

/** The time of the reminders, in a window on the profile. */
export function ReminderForm({ close }: { close: () => void }) {
  const userId = useUserId();
  const before = readReminder(userId);
  const [time, setTime] = useState(isTime(before) ? before : USUAL);
  const [refused, setRefused] = useState(false);
  const save = useSubmit(async () => {
    const { mayRemind, planReminders } = await phone();
    if (!(await mayRemind())) return setRefused(true);
    keepReminder(userId, time);
    await planReminders(userId);
    close();
  });
  const turnOff = useSubmit(async () => {
    keepReminder(userId, 'off');
    await (await phone()).planReminders(userId);
    close();
  });
  const busy = save.busy || turnOff.busy;
  return (
    <form className="form" onSubmit={(event) => { event.preventDefault(); if (isTime(time)) void save.submit(); }}>
      <p>{t('Telefoni të kujton në ditët e tua të stërvitjes, rreth kësaj ore. Nëse e ke bërë stërvitjen, nuk të shqetëson.')}</p>
      <Field label={t('Ora')} type="time" required value={time} onChange={(event) => setTime(event.target.value)} />
      <FormError message={refused ? t('Telefoni nuk i lejon njoftimet e Trupi365. Lejoji te cilësimet e telefonit, te aplikacioni Trupi365, pastaj provo përsëri.') : save.error || turnOff.error} />
      <div className="form__buttons">
        <button type="submit" className="button button--accent" disabled={busy}>{save.busy ? t('Po ruhet…') : isTime(before) ? t('Ruaj') : t('Ndize kujtesën')}</button>
        {isTime(before) && <button type="button" className="button button--quiet" disabled={busy} onClick={() => turnOff.submit()}>{t('Fike')}</button>}
      </div>
    </form>
  );
}

/** On "Java ime": plans the reminders after every look at the week, and offers them once to who has not chosen yet. */
export function Reminders({ days, trained }: { days: number[]; trained: string[] | undefined }) {
  const userId = useAuth().user?.id;
  const navigate = useNavigate();
  const [hidden, setHidden] = useState(false);
  const plan = trained && JSON.stringify({ days, trained: trained.slice(0, 60) });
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
