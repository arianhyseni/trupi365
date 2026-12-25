import { useId, useState } from 'react';
import { useSubmit } from '../account/useSubmit';
import { DateField } from '../components/DateField';
import { Checkbox, FormError } from '../components/FormParts';
import { formatDate, todayIso } from '../lib/date';
import { AdminPage } from './AdminPages';
import { loadAnnouncement, saveAnnouncement, type Announcement } from './data';
import { useLoad } from './useLoad';

export function AnnouncementPage() {
  const { data, error } = useLoad(loadAnnouncement);
  return (
    <AdminPage title="Njoftimi" error={error} loading={data === undefined}>
      <p className="lead">Një mesazh që të gjithë anëtarët e shohin te "Java ime". Nuk dërgohet me email.</p>
      <AnnouncementForm saved={data ?? { text: '', active: true, ends_on: null }} />
    </AdminPage>
  );
}

/** What members see now, in words. */
function stateOf({ active, ends_on }: Announcement): string {
  if (!active) return 'U ruajt. Njoftimi është i fikur.';
  return ends_on ? `U ruajt. Anëtarët e shohin deri më ${formatDate(ends_on)}.` : 'U ruajt. Anëtarët e shohin derisa ta fikësh.';
}

function AnnouncementForm({ saved }: { saved: Announcement }) {
  const id = useId();
  const today = todayIso();
  const over = saved.ends_on !== null && saved.ends_on < today;
  const [text, setText] = useState(saved.text);
  const [active, setActive] = useState(saved.active && !over);
  const [endsOn, setEndsOn] = useState(over ? null : saved.ends_on);
  const [done, setDone] = useState<string | null>(null);

  const { busy, error, submit } = useSubmit(async () => {
    setDone(null);
    const next = { text, active, ends_on: endsOn };
    await saveAnnouncement(next);
    setDone(stateOf(next));
  });

  return (
    <form className="form admin__form" onSubmit={submit} onChange={() => setDone(null)}>
      {over && <p>Njoftimi i fundit u mbyll më {formatDate(saved.ends_on!)}.</p>}
      <div className="field">
        <label htmlFor={id}>Mesazhi</label>
        <textarea id={id} rows={4} required maxLength={500} aria-describedby={`${id}-hint`} value={text} onChange={(e) => setText(e.target.value)} />
        <small id={`${id}-hint`}>{text.length} nga 500 shenja</small>
      </div>
      <DateField label="Deri kur? (lëre bosh nëse nuk ka datë)" min={today} value={endsOn} onChange={(v) => { setEndsOn(v); setDone(null); }} />
      <Checkbox checked={active} onChange={(e) => setActive(e.target.checked)}>Shfaqe për anëtarët</Checkbox>
      <FormError message={error} />
      <p role="status">{done}</p>
      <button className="button button--accent" disabled={busy || !text.trim()}>{busy ? 'Po ruhet…' : 'Ruaje'}</button>
    </form>
  );
}
