import { useEffect, useRef, useState } from 'react';
import { drawGoogleButton, googleClientId } from '../account/google';
import { errorMessage } from '../account/messages';
import { FormError } from './FormParts';
import { PhoneGoogleButton } from './PhoneGoogleButton';
import { t } from '../i18n';
import { inApp } from '../lib/app';

/** Google's button above an email form. Without it (blocked or offline), the email form still works. */
export const GoogleButton = inApp ? PhoneGoogleButton : WebsiteButton;

function WebsiteButton({ text }: { text: 'signin_with' | 'signup_with' }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(!googleClientId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!googleClientId || !ref.current) return;
    drawGoogleButton(ref.current, text, async (signIn) => {
      setBusy(true);
      setError(null);
      try {
        await signIn();
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setBusy(false);
      }
    }).catch(() => setFailed(true));
  }, [text]);

  if (failed) return null;
  return (
    <div className="google">
      <div className="google__button" ref={ref} />
      {busy && <p className="muted" role="status">{t('Po hyn me Google…')}</p>}
      <FormError message={error} />
      <p className="google__or">{t('ose me email')}</p>
    </div>
  );
}
