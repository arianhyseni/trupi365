import { useEffect, useState } from 'react';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import { t } from '../i18n';
import { Field, FormError } from './FormParts';

/** The app on the phone that is being connected, or the one that is already connected. */
interface App { id: string; qr?: string; secret?: string }

/** The second step of signing in: a code from an app on the phone. The first time, it connects that app. */
export function SecondStep({ onDone }: { onDone: () => void }) {
  /** Undefined while it loads, null when no app is connected yet. */
  const [app, setApp] = useState<App | null | undefined>();
  const [code, setCode] = useState('');

  const look = useSubmit(async () => {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) throw error;
    setApp(data.totp[0] ?? null);
  });
  useEffect(() => { look.submit(); }, []);

  const connect = useSubmit(async () => {
    const { data: known, error: failed } = await supabase.auth.mfa.listFactors();
    if (failed) throw failed;
    // What is left of a try that was never finished would stand in the way.
    for (const factor of known.all) if (factor.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: factor.id });
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', issuer: 'Trupi365' });
    if (error) throw error;
    // The picture comes as plain SVG after a comma. A # in it would end the address, so it is encoded.
    const [kind, ...svg] = data.totp.qr_code.split(',');
    setApp({ id: data.id, qr: `${kind},${encodeURIComponent(svg.join(','))}`, secret: data.totp.secret });
  });

  const confirm = useSubmit(async () => {
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: app!.id, code });
    if (error) {
      setCode('');
      throw error;
    }
    onDone();
  });

  if (app === undefined) {
    return look.error
      ? <><FormError message={look.error} /><button type="button" className="button button--quiet" onClick={() => look.submit()}>{t('Provo përsëri')}</button></>
      : <p role="status">{t('Po hapet…')}</p>;
  }

  if (app === null) {
    return (
      <>
        <p className="lead">{t('Paneli mbrohet me një hap të dytë: një kod nga telefoni yt. Kështu, askush nuk hyn vetëm me fjalëkalimin tënd.')}</p>
        <p>{t('Të duhet një aplikacion për kode, si Microsoft Authenticator ose Google Authenticator.')}</p>
        <FormError message={connect.error} />
        <button type="button" className="button button--accent button--big" disabled={connect.busy} onClick={() => connect.submit()}>{connect.busy ? t('Po hapet…') : t('Vazhdo te kodi QR')}</button>
      </>
    );
  }

  return (
    <form className="form" onSubmit={confirm.submit}>
      <p className="lead">{app.qr ? t('Skano këtë kod QR me aplikacionin. Pastaj shkruaj kodin me 6 shifra që shfaq ai.') : t('Hap aplikacionin e kodeve në telefon dhe shkruaj kodin me 6 shifra për Trupi365.')}</p>
      {app.qr && <img className="second-step__qr" src={app.qr} alt={t('Kodi QR për aplikacionin')} width="200" height="200" />}
      {app.secret && <p>{t('Nuk mund ta skanosh? Shkruaje këtë çelës në aplikacion:')} <code className="second-step__key">{app.secret.match(/.{1,4}/g)!.join(' ')}</code></p>}
      <Field icon="lock" label={t('Kodi nga telefoni')} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
      <FormError message={confirm.error} />
      <button className="button button--accent button--big" disabled={confirm.busy}>{confirm.busy ? t('Po kontrollohet…') : t('Konfirmo kodin')}</button>
    </form>
  );
}
