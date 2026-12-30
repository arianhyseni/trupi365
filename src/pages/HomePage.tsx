import { Suspense, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { choicesQuery, toSport } from '../account/options';
import { hasSavedSession } from '../account/supabase';
import { AgeHero } from '../components/AgeHero';
import { AppSoon } from '../components/AppSoon';
import { DayBar } from '../components/DayBar';
import { PageHead } from '../components/PageHead';
import { Rich } from '../components/Rich';
import { Sheet } from '../components/Sheet';
import { SportPicker } from '../components/SportPicker';
import { toAge } from '../data/ageLooks';
import { sportLooks } from '../data/sportLooks';
import { lazyPart } from '../lib/lazyPart';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';

// This holds the rules of the programs, and lies below the first screen.
export const ProgramPreview = lazyPart(() => import('../components/ProgramPreview').then((part) => part.ProgramPreview));

/** The first page is for visitors. Members open their week instead. */
export function HomePage() {
  const { status } = useAuth();
  if (status === 'in' || status === 'code') return <Navigate to="/java-ime" replace />;
  // Someone who was signed in here most likely still is, so the first page doesn't flash by.
  if (status === 'loading' && hasSavedSession()) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  return <VisitorPage />;
}

function VisitorPage() {
  // The choice is in the address, so Back and refresh keep it.
  const [params, setParams] = useSearchParams();
  // Sign-up sends people without a sport back here, to /#sporti.
  const [choosing, setChoosing] = useState(useLocation().hash === '#sporti');
  const sport = toSport(params.get('sporti')) ?? 'fitness';
  useSportColor(sport);
  const age = toAge(params.get('mosha'));
  const keep = (changes: Record<string, string>) => setParams((now) => ({ ...Object.fromEntries(now), ...changes }), { replace: true, preventScrollReset: true });
  const look = sportLooks[sport];
  const [days, setDays] = useState<readonly number[]>([0, 2, 4]);

  return (
    <>
      <PageHead
        title={t('Trupi365: stërvitje në shqip, në shtëpi dhe në palestër')}
        description={t('Programi yt i stërvitjes, në shqip dhe falas: fitnes, aerobi, HIIT dhe stërvitje funksionale, sipas moshës dhe qëllimit tënd, në shtëpi ose në palestër.')}
        path="/"
      />
      <AgeHero chosen={age} onNext={(picked) => { if (picked) keep({ mosha: String(picked) }); setChoosing(true); }} />
      {choosing && (
        <Sheet className="sheet--sports" title={t('Zgjidh sportin tënd')} onClose={() => setChoosing(false)}>
          <SportPicker sport={sport} onChange={(value) => keep({ sporti: value })}>
            <Link className="button button--big button--glass" to={`/regjistrohu?${choicesQuery(sport, age)}`}>{t('Vazhdo me {withName}', { withName: look.withName })}</Link>
            <p><Rich text="Ke llogari? <a>Hyr</a>" tags={{ a: <Link to="/hyr" /> }} /></p>
          </SportPicker>
        </Sheet>
      )}

      <section className="section gutter">
        <div className="container preview">
          <DayBar days={days} onChange={setDays} />
          <Suspense><ProgramPreview age={age} days={days} /></Suspense>
        </div>
      </section>

      <section className="join gutter">
        <img key={sport} src={look.alone} alt="" width="560" height="560" loading="lazy" />
        <h2>{t('Gati për {withName}?', { withName: look.withName })}</h2>
        <Link className="button button--accent button--big" to={`/regjistrohu?${choicesQuery(sport, age)}`}>{t('Regjistrohu falas')}</Link>
        <p><Link className="button button--quiet button--small" to="/hyr">{t('Kam llogari, hyr')}</Link></p>
      </section>

      <AppSoon />
    </>
  );
}
