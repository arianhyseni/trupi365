import { isAuthError } from '@supabase/supabase-js';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import { FormError } from '../components/FormParts';
import { GatePage } from '../components/GatePage';
import { t } from '../i18n';
import { Rich } from '../components/Rich';

const kinds = {
  email: {
    title: t('Konfirmo llogarinë'),
    text: t('Edhe një klikim dhe llogaria jote është gati.'),
    button: t('Konfirmo llogarinë'),
    next: '/fillimi',
  },
  recovery: {
    title: t('Fjalëkalim i ri'),
    text: t('Vazhdo për të zgjedhur një fjalëkalim të ri.'),
    button: t('Vazhdo'),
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
      <GatePage title={t('Lidhja nuk vlen më')}>
        <p className="lead" role="status">{t('Lidhja nga email-i ka skaduar ose është përdorur.')}</p>
        {type === 'recovery' ? (
          <p><Link className="button button--quiet button--small" to="/harrova-fjalekalimin">{t('Kërko një lidhje të re')}</Link></p>
        ) : (
          <p><Rich text="Nëse e ke konfirmuar llogarinë, <a>hyr këtu</a>. Nëse jo, <a2>regjistrohu përsëri</a2> me të njëjtin email dhe të dërgojmë një lidhje të re." tags={{ a: <Link to="/hyr" />, a2: <Link to="/regjistrohu" /> }} /></p>
        )}
      </GatePage>
    );
  }

  return (
    <GatePage title={kind.title}>
      <p className="lead">{kind.text}</p>
      <form className="form" onSubmit={submit}>
        <FormError message={error} />
        <button className="button button--accent button--big" disabled={busy}>{busy ? t('Po hapet…') : kind.button}</button>
      </form>
    </GatePage>
  );
}
