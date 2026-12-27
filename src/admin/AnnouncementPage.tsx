import { useId, useState } from 'react';
import body from '../assets/body/front.webp';
import { useSubmit } from '../account/useSubmit';
import { Brand } from '../components/Brand';
import { DateField } from '../components/DateField';
import { Checkbox, FormError } from '../components/FormParts';
import { formatDate, todayIso } from '../lib/date';
import { shortWeekdays } from '../data/plans';
import { AdminIcon } from './AdminIcon';
import { AdminPage } from './AdminPages';
import { loadAnnouncement, saveAnnouncement, type Announcement } from './data';
import { useFacts } from './facts';
import { isShown } from './format';
import { Chips } from './Parts';
import { useLoad } from './useLoad';
import { t } from '../i18n';

export function AnnouncementPage() {
  const { data, error } = useLoad(loadAnnouncement);
  return (
    <AdminPage title={t('Njoftimi')} more={t('Nuk dërgohet me email')} error={error} loading={data === undefined}>
      <AnnouncementForm saved={data ?? { text: '', english: '', active: true, ends_on: null }} />
    </AdminPage>
  );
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
  /** What is on the page differs from what members see. */
  const [changed, setChanged] = useState(false);
  const [language, setLanguage] = useState<'sq' | 'en'>('sq');
  const { refresh } = useFacts();
  const next: Announcement = { text, english, active, ends_on: endsOn };
  const shown = isShown(next, today);

  const { busy, error, submit } = useSubmit(async () => {
    setDone(null);
    await saveAnnouncement(next);
    setDone(t('U ruajt.'));
    setChanged(false);
    await refresh();
  });

  const touch = () => { setDone(null); setChanged(true); };

  return (
    <div className="adm-split adm-split--announcement">
      <form className="adm-panel adm-announcement" onSubmit={submit} onChange={touch}>
        <div className="adm-announcement__state" data-on={shown}>
          <AdminIcon name={shown ? 'eye' : 'eyeOff'} />
          <p>
            <b>{shown ? t('Anëtarët e shohin te "Java ime"') : t('Njoftimi është i fikur')}</b>
            <small>{shown ? (endsOn ? t('deri më {date}', { date: formatDate(endsOn) }) : t('derisa ta fikësh')) : over ? t('Njoftimi i fundit u mbyll më {ends_on}.', { ends_on: formatDate(saved.ends_on!) }) : t('Askush nuk e sheh')}{changed && `. ${t('Vlen pasi ta ruash.')}`}</small>
          </p>
        </div>
        <div className="field">
          <label htmlFor={id}>{t('Mesazhi shqip')}</label>
          <textarea id={id} rows={5} required maxLength={500} aria-describedby={`${id}-hint`} value={text} onChange={(e) => { setText(e.target.value); setLanguage('sq'); }} />
          <small id={`${id}-hint`}>{t('{count} nga 500 shenja', { count: text.length })}</small>
        </div>
        <div className="field">
          <label htmlFor={`${id}-en`}>{t('Mesazhi anglisht')}</label>
          <textarea id={`${id}-en`} rows={5} maxLength={500} aria-describedby={`${id}-en-hint`} value={english} onChange={(e) => { setEnglish(e.target.value); setLanguage('en'); }} />
          <small id={`${id}-en-hint`}>{t('Pa këtë, njoftimi nuk shfaqet te faqja në anglisht.')}</small>
        </div>
        <DateField label={t('Deri kur? (lëre bosh nëse nuk ka datë)')} min={today} value={endsOn} onChange={(v) => { setEndsOn(v); touch(); }} />
        <div className="adm-switch"><Checkbox role="switch" checked={active} onChange={(e) => setActive(e.target.checked)}><b>{t('Shfaqe për anëtarët')}</b></Checkbox></div>
        <div className="adm-save">
          <p role="status">{done}</p>
          <FormError message={error} />
          <button className="button button--accent" disabled={busy || !text.trim()}><AdminIcon name="tick" />{busy ? t('Po ruhet…') : t('Ruaje')}</button>
        </div>
      </form>
      <section className="adm-panel adm-preview">
        <header><h2>{t('Si e shohin')}</h2><Chips label={t('Gjuha')} options={languages} value={language} onChange={setLanguage} /></header>
        <Phone text={active ? (language === 'sq' ? text : english).trim() : ''} />
      </section>
    </div>
  );
}

const languages = [{ value: 'sq' as const, label: t('Shqip') }, { value: 'en' as const, label: 'English' }];

/** "Java ime" on a phone, with the message as it is being written. */
function Phone({ text }: { text: string }) {
  return (
    <div className="adm-phone" aria-hidden="true">
      <Brand />
      {text && <p>{text}</p>}
      <div>
        <h3>{t('Java jote')}</h3>
        <img src={body} alt="" />
        <ol>{shortWeekdays.map((day, i) => <li key={day} data-done={i % 2 === 0 && i < 5}>{day}</li>)}</ol>
      </div>
    </div>
  );
}
