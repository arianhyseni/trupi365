import { useSignOut } from '../account/useSignOut';
import { contactEmail } from '../data/contact';
import { t } from '../i18n';
import { FormError } from './FormParts';
import { GatePage } from './GatePage';
import { Rich } from './Rich';
import { EnterCode } from './SecondStep';

/** Stands in for a page of members until the code from the phone is entered. */
export function CodePage() {
  const { busy, error, signOut } = useSignOut();
  return (
    <GatePage title={t('Edhe një hap')}>
      <EnterCode />
      {contactEmail && (
        <details className="second-step__lost">
          <summary>{t('Nuk e ke më telefonin?')}</summary>
          <p><Rich text="Na shkruaj te {email} nga adresa me të cilën hyn. Ta heqim hapin e dytë dhe hyn pa kod." values={{ email: <a href={`mailto:${contactEmail}?subject=${encodeURIComponent(t('Nuk e kam më telefonin me kodet'))}`}>{contactEmail}</a> }} /></p>
        </details>
      )}
      <div className="gate__ways"><button type="button" className="button button--quiet button--small" disabled={busy} onClick={() => signOut()}>{t('Dil')}</button></div>
      <FormError message={error} />
    </GatePage>
  );
}
