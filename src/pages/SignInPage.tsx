import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import { Field, FormError, FormPage } from '../components/FormParts';
import { GoogleButton } from '../components/GoogleButton';
import { t } from '../i18n';
import { Rich } from '../components/Rich';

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

  if (status === 'in') return <Navigate to={from} replace />;

  return (
    <FormPage title={t('Hyr')}>
      {state?.linkFailed && <p className="lead">{t('Lidhja nga email-i ka skaduar ose është përdorur. Provo të hysh me fjalëkalimin tënd.')}</p>}
      <GoogleButton text="signin_with" />
      <form className="form" onSubmit={submit}>
        <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label={t('Fjalëkalimi')} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <FormError message={error} />
        <button className="button button--accent button--big" disabled={busy}>{busy ? t('Po hyn…') : t('Hyr')}</button>
      </form>
      <p><Link to="/harrova-fjalekalimin">{t('Harrova fjalëkalimin')}</Link></p>
      <p><Rich text="Nuk ke llogari? <a>Regjistrohu falas</a>" tags={{ a: <Link to="/regjistrohu" /> }} /></p>
    </FormPage>
  );
}
