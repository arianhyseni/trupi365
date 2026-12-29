import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { CodePage } from '../components/CodePage';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { PageHead } from '../components/PageHead';
import { FormPage } from '../components/FormParts';
import { Rich } from '../components/Rich';
import { contactEmail } from '../data/contact';
import { t } from '../i18n';

/**
 * Open to everyone, because Google Play asks for a public address where people can delete their account without the app.
 * It must name Trupi365, show the steps, and say what is deleted and what stays for how long.
 */
export function DeleteAccountPage() {
  const { status, user } = useAuth();
  const [asking, setAsking] = useState(false);
  const [deleted, setDeleted] = useState(false);

  if (status === 'code') return <CodePage />;
  return (
    <FormPage title={t('Fshi llogarinë')} head={<PageHead title={t('Fshi llogarinë')} description={t('Si ta fshish llogarinë në Trupi365 dhe të dhënat e tua, edhe pa aplikacionin.')} path="/fshi-llogarine" />}>
      <div className="legal">
        {deleted ? (
          <p className="lead" role="status">{t('Llogaria jote dhe të dhënat e saj u fshinë.')}</p>
        ) : (
          <>
            <p className="lead">{t('Këtu mund ta fshish llogarinë tënde në Trupi365 dhe të dhënat e saj.')}</p>
            {status === 'in' && (asking ? (
              <ConfirmDelete userId={user.id} onNo={() => setAsking(false)} onDeleted={() => setDeleted(true)} />
            ) : (
              <>
                <p><Rich text="Ke hyrë si <b>{email}</b>." values={{ email: user.email }} /></p>
                <div className="form__buttons"><button type="button" className="button button--danger" onClick={() => setAsking(true)}>{t('Fshi llogarinë')}</button></div>
              </>
            ))}
            {status === 'out' && (
              <>
                <ol>
                  <li>{t('Hyr me email-in tënd ose me Google.')}</li>
                  <li>{t('Pastaj kthehesh te kjo faqe. Shtyp "Fshi llogarinë".')}</li>
                  <li>{t('Konfirmo. Llogaria fshihet menjëherë.')}</li>
                </ol>
                <div className="form__buttons"><Link className="button button--accent" to="/hyr" state={{ from: '/fshi-llogarine' }}>{t('Hyr për ta fshirë')}</Link></div>
              </>
            )}
            {contactEmail && (
              <>
                <h2>{t('Nëse nuk mund të hysh')}</h2>
                <p><Rich text="Na shkruaj te {email} nga adresa me të cilën je regjistruar dhe kërko ta fshijmë llogarinë. E fshijmë brenda 30 ditësh." values={{ email: <a href={`mailto:${contactEmail}?subject=${encodeURIComponent(t('Fshini llogarinë time në Trupi365'))}`}>{contactEmail}</a> }} /></p>
              </>
            )}
          </>
        )}
        <h2>{t('Çfarë fshihet')}</h2>
        <ul>
          <li>{t('Llogaria: email-i, fjalëkalimi dhe lidhja me Google.')}</li>
          <li>{t('Profili: emri, fotoja, gjinia, viti i lindjes, gjatësia, pesha dhe përgjigjet për stërvitjen.')}</li>
          <li>{t('Përgjigjet për shëndetin, testet, masat e trupit dhe shënimet e gjumit.')}</li>
          <li>{t('Matjet nga ora: rrahjet e zemrës, hapat dhe kaloritë.')}</li>
          <li>{t('Programet, ushtrimet e tua, gara, kalendari, stërvitjet e bëra, shënimet e tyre dhe progresi.')}</li>
          <li>{t('Biseda me ne te "Na shkruaj".')}</li>
        </ul>
        <h2>{t('Çfarë mbetet dhe sa gjatë')}</h2>
        <ul>
          <li>{t('Regjistrat teknikë te Supabase, rreth një ditë.')}</li>
          <li>{t('Email-et që të kemi dërguar për llogarinë, te Resend, 30 ditë.')}</li>
          <li>{t('Email-et që na ke shkruar vetë, derisa të na kërkosh t\'i fshijmë.')}</li>
          <li>{t('Nëse llogarinë ta fshijmë ne, data dhe një numër pa emër e pa email.')}</li>
        </ul>
        <h2 id="pjese">{t('Fshi vetëm një pjesë')}</h2>
        <p>{t('Mund t\'i fshish disa të dhëna dhe ta mbash llogarinë:')}</p>
        <ul>
          <li>{t('Përgjigjet për shëndetin, te "Profili im".')}</li>
          <li>{t('Çdo stërvitje, te "Kalendari".')}</li>
          <li>{t('Çdo test dhe çdo shënim për peshën, te "Progresi".')}</li>
          <li>{t('Çdo masë e trupit, te "Masat e trupit".')}</li>
          <li>{t('Çdo shënim për gjumin, te "Gjumi".')}</li>
          <li>{t('Të dhënat nga ora, te "Profili im", "Ora jote".')}</li>
          <li>{t('Bisedën me ne, te "Na shkruaj".')}</li>
        </ul>
        <p><Rich text="Më shumë te <a>politika e privatësisë</a>." tags={{ a: <Link to="/privatesia" /> }} /></p>
      </div>
    </FormPage>
  );
}
