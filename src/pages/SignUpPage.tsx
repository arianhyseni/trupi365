import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import { Checkbox, Field, FormError, FormPage } from '../components/FormParts';

export const MIN_PASSWORD = 8;

export function SignUpPage() {
  const { status } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const { busy, error, submit } = useSubmit(async () => {
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: `${location.origin}/fillimi` },
    });
    if (error) throw error;
    setSent(true);
  });

  if (status === 'in') return <Navigate to="/java-ime" replace />;

  if (sent) {
    return (
      <FormPage title="Shiko email-in">
        <p className="lead" role="status">Të dërguam një lidhje te <b>{email.trim()}</b>. Hape për ta konfirmuar llogarinë, pastaj vazhdojmë me qëllimin tënd.</p>
        <p>Nuk erdhi? Kërko te "Spam". Nëse ke llogari me këtë email, <Link to="/hyr">hyr këtu</Link>.</p>
      </FormPage>
    );
  }

  return (
    <FormPage title="Regjistrohu falas">
      <form className="form" onSubmit={submit}>
        <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Fjalëkalimi" hint={`Të paktën ${MIN_PASSWORD} shenja.`} type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} value={password} onChange={(e) => setPassword(e.target.value)} />
        <Checkbox required>Jam 18 vjeç ose më shumë dhe pranoj <Link to="/kushtet" target="_blank">kushtet</Link>. Kam lexuar <Link to="/privatesia" target="_blank">si ruhen të dhënat e mia</Link>.</Checkbox>
        <FormError message={error} />
        <button className="button button--accent button--big" disabled={busy}>{busy ? 'Po krijohet…' : 'Krijo llogarinë'}</button>
      </form>
      <p>Ke llogari? <Link to="/hyr">Hyr</Link></p>
    </FormPage>
  );
}
