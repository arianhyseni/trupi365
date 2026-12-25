import { useId, useState } from 'react';
import { useSubmit } from '../account/useSubmit';
import { DateField } from '../components/DateField';
import { Checkbox, FormError } from '../components/FormParts';
import { formatDate, todayIso } from '../lib/date';
import { AdminPage } from './AdminPages';
import { loadAnnouncement, saveAnnouncement, type Announcement } from './data';
import { useLoad } from './useLoad';
import { t } from '../i18n';

export function AnnouncementPage() {
  const { data, error } = useLoad(loadAnnouncement);
  return (
    <AdminPage title={t('Njoftimi')} error={error} loading={data === undefined}>
      <p className="lead">{t('Një mesazh që të gjithë anëtarët e shohin te "Java ime". Nuk dërgohet me email.')}</p>
      <AnnouncementForm saved={data ?? { text: '', english: '', active: true, ends_on: null }} />
    </AdminPage>
  );
}

/** What members see now, in words. */
function stateOf({ active, ends_on }: Announcement): string {
  if (!active) return t('U ruajt. Njoftimi është i fikur.');
  return ends_on ? t('U ruajt. Anëtarët e shohin deri më {ends_on}.', { ends_on: formatDate(ends_on) }) : t('U ruajt. Anëtarët e shohin derisa ta fikësh.');
}

function AnnouncementForm({ saved }: { saved: Announcement }) {
  const id = useId();
  const today = todayIso();
  const over = saved.ends_on !== null && saved.ends_on < today;
  const [text, setText] = useState(saved.text);
  const [english, setEnglish] = useState(saved.english);
  const [active, setActive] = useState(saved.active && !over);
  const [endsOn, setEndsOn] = useState(over ? null : saved.ends_on);
  const [done, setDone] = useState<string | null>(null);

  const { busy, error, submit } = useSubmit(async () => {
    setDone(null);
    const next = { text, english, active, ends_on: endsOn };
    await saveAnnouncement(next);
    setDone(stateOf(next));
  });

  return (
    <form className="form admin__form" onSubmit={submit} onChange={() => setDone(null)}>
      {over && <p>{t('Njoftimi i fundit u mbyll më {ends_on}.', { ends_on: formatDate(saved.ends_on!) })}</p>}
      <div className="field">
        <label htmlFor={id}>{t('Mesazhi shqip')}</label>
        <textarea id={id} rows={4} required maxLength={500} aria-describedby={`${id}-hint`} value={text} onChange={(e) => setText(e.target.value)} />
        <small id={`${id}-hint`}>{t('{count} nga 500 shenja', { count: text.length })}</small>
      </div>
      <div className="field">
        <label htmlFor={`${id}-en`}>{t('Mesazhi anglisht')}</label>
        <textarea id={`${id}-en`} rows={4} maxLength={500} aria-describedby={`${id}-en-hint`} value={english} onChange={(e) => setEnglish(e.target.value)} />
        <small id={`${id}-en-hint`}>{t('Pa këtë, njoftimi nuk shfaqet te faqja në anglisht.')}</small>
      </div>
      <DateField label={t('Deri kur? (lëre bosh nëse nuk ka datë)')} min={today} value={endsOn} onChange={(v) => { setEndsOn(v); setDone(null); }} />
      <Checkbox checked={active} onChange={(e) => setActive(e.target.checked)}>{t('Shfaqe për anëtarët')}</Checkbox>
      <FormError message={error} />
      <p role="status">{done}</p>
      <button className="button button--accent" disabled={busy || !text.trim()}>{busy ? t('Po ruhet…') : t('Ruaje')}</button>
    </form>
  );
}
