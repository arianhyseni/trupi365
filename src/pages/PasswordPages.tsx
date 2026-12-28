import { isAuthError } from '@supabase/supabase-js';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import { Field, FormError } from '../components/FormParts';
import { GatePage } from '../components/GatePage';
import { SecondStep } from '../components/SecondStep';
import { linkTo } from '../i18n/address';
import { MIN_PASSWORD } from './SignUpPage';
import { t } from '../i18n';
import { Rich } from '../components/Rich';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { busy, error, submit } = useSubmit(async () => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: linkTo('/fjalekalim-i-ri') });
    if (error) throw error;
    setSent(true);
  });

  return (
    <GatePage title={t('Harrova fjalëkalimin')}>
      {sent ? (
        <p className="lead" role="status">{t('Nëse ka llogari me këtë email, të dërguam një lidhje për fjalëkalim të ri. Kërko edhe te "Spam".')}</p>
      ) : (
        <form className="form" onSubmit={submit}>
          <Field icon="mail" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <FormError message={error} />
          <button className="button button--accent button--big" disabled={busy}>{busy ? t('Po dërgohet…') : t('Dërgo lidhjen')}</button>
        </form>
      )}
      <p><Link className="button button--quiet button--small" to="/hyr">{t('Kthehu te hyrja')}</Link></p>
    </GatePage>
  );
}

/** Opened from the link in the email, which signs the member in first. */
export function NewPasswordPage() {
  const { status } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  /** Admins also need the code from their phone, so an open mailbox is not enough for a new password. */
  const [needsCode, setNeedsCode] = useState(false);
  const { busy, error, submit } = useSubmit(async () => {
    const { error } = await supabase.auth.updateUser({ password });
    if (isAuthError(error) && error.code === 'insufficient_aal') return setNeedsCode(true);
    if (error) throw error;
    navigate('/java-ime', { replace: true });
  });

  return (
    <GatePage title={t('Fjalëkalim i ri')}>
      {status === 'loading' && <p role="status">{t('Po hapet…')}</p>}
      {status === 'out' && <p className="lead"><Rich text="Lidhja ka skaduar ose është përdorur. <a>Kërko një të re</a>." tags={{ a: <Link to="/harrova-fjalekalimin" /> }} /></p>}
      {status === 'in' && needsCode && <SecondStep onDone={() => { setNeedsCode(false); submit(); }} />}
      {status === 'in' && !needsCode && (
        <form className="form" onSubmit={submit}>
          <Field icon="lock" label={t('Fjalëkalimi i ri')} hint={t('Të paktën {min} shenja.', { min: MIN_PASSWORD })} type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} value={password} onChange={(e) => setPassword(e.target.value)} />
          <FormError message={error} />
          <button className="button button--accent button--big" disabled={busy}>{busy ? t('Po ruhet…') : t('Ruaje')}</button>
        </form>
      )}
    </GatePage>
  );
}
