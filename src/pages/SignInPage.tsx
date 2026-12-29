import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import { Field, FormError } from '../components/FormParts';
import { GatePage } from '../components/GatePage';
import { PageHead } from '../components/PageHead';
import { GoogleButton } from '../components/GoogleButton';
import { t } from '../i18n';
import { Icon } from '../components/Icon';

export function SignInPage() {
  const { status } = useAuth();
  const state = useLocation().state as { from?: string; linkFailed?: boolean } | null;
  const from = state?.from ?? '/java-ime';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { busy, error, submit } = useSubmit(async () => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  });

  if (status === 'in' || status === 'code') return <Navigate to={from} replace />;

  return (
    <GatePage title={t('Hyr')} head={<PageHead title={t('Hyr në llogari')} description={t('Hyr në llogarinë tënde në Trupi365 dhe vazhdo javën tënde të stërvitjes.')} path="/hyr" />}>
      {state?.linkFailed && <p className="lead">{t('Lidhja nga email-i ka skaduar ose është përdorur. Provo të hysh me fjalëkalimin tënd.')}</p>}
      <GoogleButton text="signin_with" />
      <form className="form" onSubmit={submit}>
        <Field icon="mail" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field icon="lock" label={t('Fjalëkalimi')} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <FormError message={error} />
        <button className="button button--accent button--big" disabled={busy}>{busy ? t('Po hyn…') : t('Hyr')}</button>
      </form>
      <div className="gate__ways">
        <Link className="button button--quiet button--small" to="/harrova-fjalekalimin"><Icon name="key" />{t('Harrova fjalëkalimin')}</Link>
        <Link className="button button--quiet button--small" to="/regjistrohu">{t('Regjistrohu falas')}</Link>
      </div>
    </GatePage>
  );
}
