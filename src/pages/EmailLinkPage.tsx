import { isAuthError } from '@supabase/supabase-js';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import { FormError, FormPage } from '../components/FormParts';

const kinds = {
  email: {
    title: 'Konfirmo llogarinë',
    text: 'Edhe një klikim dhe llogaria jote është gati.',
    button: 'Konfirmo llogarinë',
    next: '/fillimi',
  },
  recovery: {
    title: 'Fjalëkalim i ri',
    text: 'Vazhdo për të zgjedhur një fjalëkalim të ri.',
    button: 'Vazhdo',
    next: '/fjalekalim-i-ri',
  },
};

/**
 * Opened from the buttons in our emails. The link works once, and company mail scanners
 * open it before the member does, so it is only used when someone presses the button here.
 */
export function EmailLinkPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token_hash');
  const type = params.get('type') === 'recovery' ? 'recovery' : 'email';
  const kind = kinds[type];
  const [expired, setExpired] = useState(!token);
  const { busy, error, submit } = useSubmit(async () => {
    const { error } = await supabase.auth.verifyOtp({ token_hash: token!, type });
    if (isAuthError(error) && error.code === 'otp_expired') return setExpired(true);
    if (error) throw error;
    navigate(kind.next, { replace: true });
  });

  if (expired) {
    return (
      <FormPage title="Lidhja nuk vlen më">
        <p className="lead" role="status">Lidhja nga email-i ka skaduar ose është përdorur.</p>
        {type === 'recovery' ? (
          <p><Link to="/harrova-fjalekalimin">Kërko një lidhje të re</Link></p>
        ) : (
          <p>Nëse e ke konfirmuar llogarinë, <Link to="/hyr">hyr këtu</Link>. Nëse jo, <Link to="/regjistrohu">regjistrohu përsëri</Link> me të njëjtin email dhe të dërgojmë një lidhje të re.</p>
        )}
      </FormPage>
    );
  }

  return (
    <FormPage title={kind.title}>
      <p className="lead">{kind.text}</p>
      <form className="form" onSubmit={submit}>
        <FormError message={error} />
        <button className="button button--accent button--big" disabled={busy}>{busy ? 'Po hapet…' : kind.button}</button>
      </form>
    </FormPage>
  );
}
