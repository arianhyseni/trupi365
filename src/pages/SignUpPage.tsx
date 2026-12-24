import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { labelOf, sports, toSport, type Sport } from '../account/options';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import { Checkbox, Field, FormError, FormPage } from '../components/FormParts';
import { sportLooks } from '../data/sportLooks';
import { useSportColor } from '../lib/useSportColor';

export const MIN_PASSWORD = 8;

/** Visitors choose a sport on the first page. The choice is in the address, so Back and refresh keep it. */
export function SignUpPage() {
  const { status } = useAuth();
  const sport = toSport(useSearchParams()[0].get('sporti'));
  useSportColor(sport);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const { busy, error, submit } = useSubmit(async () => {
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      // The sport waits on the account until the profile exists, since the email may be opened on another device.
      options: { emailRedirectTo: `${location.origin}/fillimi`, data: { sport } },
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

  if (!sport) return <Navigate to="/" replace />;

  return (
    <FormPage title="Regjistrohu falas">
      <ChosenSport sport={sport} />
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

function ChosenSport({ sport }: { sport: Sport }) {
  const ref = useRef<HTMLDivElement>(null);
  // The button that was pressed is gone, so keyboard and screen reader users continue here.
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className="chosen-sport" ref={ref} tabIndex={-1}>
      <span className="chosen-sport__picture"><img src={sportLooks[sport].image} alt="" width="900" height="1125" /></span>
      <p>Sporti yt<b>{labelOf(sports, sport)}</b></p>
      <Link to={`/?sporti=${sport}`}>Ndrysho</Link>
    </div>
  );
}
