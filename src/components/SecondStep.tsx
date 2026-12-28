import { useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import { t } from '../i18n';
import { Field, FormError } from './FormParts';

/** The code from the app on the phone, for the phone with this id. */
function CodeForm({ factorId, children, onDone }: { factorId: string; children: ReactNode; onDone?: () => void }) {
  const [code, setCode] = useState('');
  const { busy, error, submit } = useSubmit(async () => {
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    if (error) {
      setCode('');
      throw error;
    }
    onDone?.();
  });
  return (
    <form className="form second-step" onSubmit={submit}>
      {children}
      <Field icon="lock" label={t('Kodi nga telefoni')} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
      <FormError message={error} />
      <button className="button button--accent button--big" disabled={busy}>{busy ? t('Po kontrollohet…') : t('Konfirmo kodin')}</button>
    </form>
  );
}

/** Asks for the code at sign-in. Once it is right, the session changes and the page behind opens by itself. */
export function EnterCode() {
  const [factorId, setFactorId] = useState<string | null>(null);
  const { error, submit } = useSubmit(async () => {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) throw error;
    if (data.totp.length > 0) return setFactorId(data.totp[0].id);
    // An admin turned the second step off meanwhile, so the renewed session needs no code.
    const { error: failed } = await supabase.auth.refreshSession();
    if (failed) throw failed;
  });
  useEffect(() => { submit(); }, []);

  if (factorId) return <CodeForm factorId={factorId}><p className="lead">{t('Hap aplikacionin e kodeve në telefon dhe shkruaj kodin me 6 shifra për Trupi365.')}</p></CodeForm>;
  if (!error) return <p role="status">{t('Po hapet…')}</p>;
  return <><FormError message={error} /><button type="button" className="button button--quiet" onClick={() => submit()}>{t('Provo përsëri')}</button></>;
}

/** Connects an app on the phone. From then on every sign-in asks for its code. The children say why. */
export function ConnectPhone({ children, onDone }: { children: ReactNode; onDone: () => void }) {
  const [app, setApp] = useState<{ id: string; qr: string; secret: string; uri: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const connect = useSubmit(async () => {
    const { data: known, error: failed } = await supabase.auth.mfa.listFactors();
    if (failed) throw failed;
    // What is left of a try that was never finished would stand in the way.
    for (const factor of known.all) if (factor.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: factor.id });
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', issuer: 'Trupi365' });
    if (error) throw error;
    const { qr_code, secret, uri } = data.totp;
    // The picture comes as plain SVG after a comma. A # in it would end the address, so it is encoded.
    const [kind, ...svg] = qr_code.split(',');
    setApp({ id: data.id, qr: `${kind},${encodeURIComponent(svg.join(','))}`, secret, uri });
  });

  if (!app) {
    return (
      <>
        {children}
        <p>{t('Të duhet një aplikacion për kode, si Microsoft Authenticator ose Google Authenticator.')}</p>
        <FormError message={connect.error} />
        <button type="button" className="button button--accent button--big" disabled={connect.busy} onClick={() => connect.submit()}>{connect.busy ? t('Po hapet…') : t('Lidh telefonin')}</button>
      </>
    );
  }

  const copy = () => navigator.clipboard.writeText(app.secret).then(() => setCopied(true), () => {});
  return (
    <CodeForm factorId={app.id} onDone={onDone}>
      <div className="second-step__computer">
        <p>{t('Skano këtë kod QR me aplikacionin. Pastaj shkruaj kodin me 6 shifra që shfaq ai.')}</p>
        <img className="second-step__qr" src={app.qr} alt={t('Kodi QR për aplikacionin')} width="180" height="180" />
      </div>
      <div className="second-step__phone">
        <p>{t('Hape aplikacionin, pastaj kthehu dhe shkruaj kodin me 6 shifra.')}</p>
        <a className="button button--quiet" href={app.uri}>{t('Hap aplikacionin e kodeve')}</a>
      </div>
      <details className="second-step__by-hand">
        <summary>{t('Nuk punon?')}</summary>
        <p>{t('Shkruaje këtë çelës në aplikacion:')} <code>{app.secret.match(/.{1,4}/g)!.join(' ')}</code></p>
        <button type="button" className="button button--quiet button--small" onClick={copy}>{copied ? t('U kopjua') : t('Kopjo çelësin')}</button>
      </details>
    </CodeForm>
  );
}
