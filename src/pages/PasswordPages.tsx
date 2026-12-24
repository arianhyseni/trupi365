import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import { Field, FormError, FormPage } from '../components/FormParts';
import { MIN_PASSWORD } from './SignUpPage';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { busy, error, submit } = useSubmit(async () => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/fjalekalim-i-ri` });
    if (error) throw error;
    setSent(true);
  });

  return (
    <FormPage title="Harrova fjalëkalimin">
      {sent ? (
        <p className="lead" role="status">Nëse ka llogari me këtë email, të dërguam një lidhje për fjalëkalim të ri. Kërko edhe te "Spam".</p>
      ) : (
        <form className="form" onSubmit={submit}>
          <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <FormError message={error} />
          <button className="button button--accent button--big" disabled={busy}>{busy ? 'Po dërgohet…' : 'Dërgo lidhjen'}</button>
        </form>
      )}
      <p><Link to="/hyr">Kthehu te hyrja</Link></p>
    </FormPage>
  );
}

/** Opened from the link in the email, which signs the member in first. */
export function NewPasswordPage() {
  const { status } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const { busy, error, submit } = useSubmit(async () => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    navigate('/java-ime', { replace: true });
  });

  return (
    <FormPage title="Fjalëkalim i ri">
      {status === 'loading' && <p role="status">Po hapet…</p>}
      {status === 'out' && <p className="lead">Lidhja ka skaduar ose është përdorur. <Link to="/harrova-fjalekalimin">Kërko një të re</Link>.</p>}
      {status === 'in' && (
        <form className="form" onSubmit={submit}>
          <Field label="Fjalëkalimi i ri" hint={`Të paktën ${MIN_PASSWORD} shenja.`} type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} value={password} onChange={(e) => setPassword(e.target.value)} />
          <FormError message={error} />
          <button className="button button--accent button--big" disabled={busy}>{busy ? 'Po ruhet…' : 'Ruaje'}</button>
        </form>
      )}
    </FormPage>
  );
}
