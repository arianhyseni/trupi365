import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { labelOf, sports, toSport, type Sport } from '../account/options';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import { AgreeToTerms, Field, FormError, FormPage } from '../components/FormParts';
import { GoogleButton } from '../components/GoogleButton';
import { lang } from '../i18n';
import { linkTo } from '../i18n/address';
import { sportLooks } from '../data/sportLooks';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';
import { Rich } from '../components/Rich';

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
      options: { emailRedirectTo: linkTo('/fillimi'), data: { sport, lang } },
    });
    if (error) throw error;
    setSent(true);
  });

  if (status === 'in') return <Navigate to="/java-ime" replace state={{ sport }} />;

  if (sent) {
    return (
      <FormPage title={t('Shiko email-in')}>
        <p className="lead" role="status"><Rich text={'Të dërguam një lidhje te <b>{email}</b>. Hape për ta konfirmuar llogarinë, pastaj vazhdojmë me qëllimin tënd.'} values={{ email: email.trim() }} /></p>
        <p><Rich text={'Nuk erdhi? Kërko te "Spam". Nëse ke llogari me këtë email, <a>hyr këtu</a>.'} tags={{ a: <Link to="/hyr" /> }} /></p>
      </FormPage>
    );
  }

  if (!sport) return <Navigate to="/#sporti" replace />;

  return (
    <FormPage title={t('Regjistrohu falas')}>
      <ChosenSport sport={sport} />
      <GoogleButton text="signup_with" />
      <form className="form" onSubmit={submit}>
        <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label={t('Fjalëkalimi')} hint={t('Të paktën {min} shenja.', { min: MIN_PASSWORD })} type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} value={password} onChange={(e) => setPassword(e.target.value)} />
        <AgreeToTerms />
        <FormError message={error} />
        <button className="button button--accent button--big" disabled={busy}>{busy ? t('Po krijohet…') : t('Krijo llogarinë')}</button>
      </form>
      <p><Rich text="Ke llogari? <a>Hyr</a>" tags={{ a: <Link to="/hyr" /> }} /></p>
    </FormPage>
  );
}

function ChosenSport({ sport }: { sport: Sport }) {
  const ref = useRef<HTMLDivElement>(null);
  // The button that was pressed is gone, so keyboard and screen reader users continue here.
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className="chosen-sport" ref={ref} tabIndex={-1}>
      <span className="chosen-sport__picture"><img src={sportLooks[sport].small} alt="" width="480" height="480" /></span>
      <p><Rich text={'Sporti yt<b>{sport}</b>'} values={{ sport: labelOf(sports, sport) }} /></p>
      <Link to={`/?sporti=${sport}#sporti`}>{t('Ndrysho')}</Link>
    </div>
  );
}
