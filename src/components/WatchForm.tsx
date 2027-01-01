import { useState } from 'react';
import { Link } from 'react-router';
import { useSubmit } from '../account/useSubmit';
import { useUserId } from '../account/useUserId';
import { NotAllowed, agreeToWatch, deleteWatchData, keepConnection, lookForWorkouts, readConnection } from '../account/watch';
import { formatDate, todayIso } from '../lib/date';
import { inApp } from '../lib/app';
import { toast } from '../lib/toast';
import { t } from '../i18n';
import { ConfirmBox } from './ConfirmBox';
import { Checkbox, FormError } from './FormParts';
import { Rich } from './Rich';

// The part that talks to the phone loads on its own, so the website never gets it.
const phone = () => (import.meta.env.MODE === 'app' ? import('../lib/phoneWatch') : Promise.reject(new Error('Only in the app')));

const whenText = (time: number) => {
  const date = new Date(time);
  const day = todayIso(date);
  return `${day === todayIso() ? t('sot') : formatDate(day)}, ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

const foundText = (count: number) => (count === 0 ? t('Nuk ka stërvitje të reja nga ora.') : count === 1 ? t('Erdhi 1 stërvitje e re. E gjen te "Kalendari".') : t('Erdhën {count} stërvitje të reja. I gjen te "Kalendari".', { count }));

/** What stands in the way, in words. */
type Problem = 'missing' | 'refused' | null;

/** In a window on the profile: connecting the watch, looking for workouts, and taking everything back. */
export function WatchForm({ agreed, reload, close }: { agreed: boolean; reload: () => Promise<void>; close: () => void }) {
  const userId = useUserId();
  const [connection, setConnection] = useState(() => (inApp ? readConnection(userId) : null));
  const [problem, setProblem] = useState<Problem>(null);
  const [found, setFound] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);

  const look = async () => {
    setFound(null);
    try {
      setFound(await lookForWorkouts(userId));
      setProblem(null);
    } catch (e) {
      if (!(e instanceof NotAllowed)) throw e;
      setProblem('refused');
    }
    setConnection(readConnection(userId));
  };
  const connect = useSubmit(async () => {
    setProblem(null);
    const app = await phone();
    if (!(await app.hasHealthConnect())) return setProblem('missing');
    if (!(await app.askPermission())) return setProblem('refused');
    await agreeToWatch(userId);
    if (!connection) keepConnection(userId, { since: Date.now() });
    setConnection(readConnection(userId));
    await reload();
    await look();
  });
  const again = useSubmit(look);
  const settings = useSubmit(async () => { await (await phone()).openHealthConnect(); });
  const remove = useSubmit(async () => {
    await deleteWatchData(userId);
    keepConnection(userId, null);
    await reload();
    close();
    toast({ look: 'saved', title: t('Të dhënat e orës u fshinë') });
  });
  const disconnect = () => { keepConnection(userId, null); setConnection(null); setFound(null); setProblem(null); };
  const busy = connect.busy || again.busy || remove.busy;

  return (
    <div className="form watch-form">
      {problem === 'missing' && <p className="form-error" role="alert">{t('Ky telefon nuk e ka Health Connect, ose duhet përditësuar. Kërkoje te Google Play, pastaj provo përsëri.')}</p>}
      {problem === 'refused' && (
        <div role="alert">
          <p className="form-error">{t('Trupi365 nuk ka leje t\'i lexojë stërvitjet. Provo përsëri, ose jepe lejen te Health Connect.')}</p>
          <button type="button" className="button button--quiet" onClick={() => settings.submit()}>{t('Hape Health Connect')}</button>
        </div>
      )}
      {inApp && !connection && (
        <form className="form" onSubmit={connect.submit}>
          {!problem && <p>{t('Ecjet dhe stërvitjet nga ora vijnë vetë te kalendari yt, edhe ato të 7 ditëve të fundit.')}</p>}
          {!problem && <p>{t('Së pari, te aplikacioni i orës (Zepp, Samsung Health…) ndize Health Connect.')}</p>}
          {!agreed && <Checkbox required><Rich text="Pajtohem që Trupi365 t'i lexojë dhe t'i ruajë stërvitjet nga ora: kohën, kilometrat, hapat, kaloritë dhe rrahjet e zemrës. Rrugën jo. <a>Si ruhen të dhënat</a>" tags={{ a: <Link to="/privatesia" target="_blank" /> }} /></Checkbox>}
          <button className="button button--accent button--big" disabled={busy}>{connect.busy ? t('Po lidhet…') : t('Lidhe orën')}</button>
        </form>
      )}
      {connection && (
        <>
          <p><Rich text="<b>Ora është e lidhur.</b> Trupi365 shikon për stërvitje të reja sa herë që e hap aplikacionin." /></p>
          {connection.checked && <p className="muted">{t('Hera e fundit: {when}', { when: whenText(connection.checked) })}</p>}
          <p role="status">{again.busy || connect.busy ? t('Po kërkojmë stërvitje…') : found !== null && foundText(found)}</p>
          {found === 0 && <p className="muted">{t('Mungon një stërvitje? Hape aplikacionin e orës, prit derisa të lidhet me orën, pastaj provo përsëri. Ato nën 5 minuta nuk i marrim.')}</p>}
          <div className="form__buttons">
            <button type="button" className="button button--accent" disabled={busy} onClick={() => (problem === 'refused' ? connect.submit() : again.submit())}>{t('Kontrollo tani')}</button>
            <button type="button" className="button button--quiet" disabled={busy} onClick={disconnect}>{t('Shkëpute orën')}</button>
          </div>
        </>
      )}
      {!inApp && <p>{t('Ora lidhet në aplikacionin Trupi365 në telefon. Këtu mund t\'i fshish të dhënat e saj.')}</p>}
      <FormError message={connect.error || again.error || settings.error || remove.error} />
      {agreed && (asking ? (
        <ConfirmBox label={t('Fshi të dhënat e orës')} no={t('Jo, mbaji')} yes={remove.busy ? t('Po fshihen…') : t('Po, fshiji')} danger busy={remove.busy} onNo={() => setAsking(false)} onYes={() => remove.submit()}>
          <Rich text="<b>T'i fshijmë rrahjet, hapat dhe kaloritë nga ora dhe ta tërheqim pajtimin tënd?</b> Stërvitjet mbeten në kalendar. Kjo nuk kthehet mbrapa." />
        </ConfirmBox>
      ) : <button type="button" className="button button--quiet watch-form__delete" disabled={busy} onClick={() => setAsking(true)}>{t('Fshi të dhënat e orës')}</button>)}
    </div>
  );
}
