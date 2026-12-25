import { useState, type CSSProperties } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { choicesQuery, toSport } from '../account/options';
import { AgeHero } from '../components/AgeHero';
import { Sheet } from '../components/Sheet';
import { SportPicker } from '../components/SportPicker';
import { WeekPreview } from '../components/WeekPreview';
import { toAge } from '../data/ageLooks';
import { sportLooks } from '../data/sportLooks';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';

const steps = [
  { title: t('Zgjedh sportin'), text: t('Mund ta ndryshosh kurdo.') },
  { title: t('Krijon llogarinë'), text: t('Përgjigjet ruhen vetëm për ty.') },
  { title: t('Na tregon qëllimin dhe shëndetin'), text: t('Çfarë do të arrish, ku stërvitesh dhe për çfarë duhet pasur kujdes.') },
  { title: t('Merr javën tënde'), text: t('Ushtrimet, seritë dhe përsëritjet, ditë pas dite.') },
];

const promises = [
  { title: t('Kërcen vetëm nëse do'), text: t('Javët në shtëpi janë pa kërcime, për gjunjët dhe për fqinjët poshtë.') },
  { title: t('Shëndeti së pari'), text: t('Disa pyetje të shkurtra para ditës së parë.') },
  { title: t('Në shtëpi, në palestër ose në pishinë'), text: t('Java ndjek vendin ku stërvitesh dhe ditët që ke.') },
  { title: t('Me specialist, jo me hamendje'), text: t('Ushtrimet dhe programet i kontrollon një specialist i forcës dhe kondicionit, me përvojë edhe në not.') },
];

export function HomePage() {
  const { status } = useAuth();
  // The choice is in the address, so Back and refresh keep it.
  const [params, setParams] = useSearchParams();
  // Sign-up sends people without a sport back here, to /#sporti.
  const [choosing, setChoosing] = useState(useLocation().hash === '#sporti');
  const sport = toSport(params.get('sporti')) ?? 'fitness';
  useSportColor(sport);
  const age = toAge(params.get('mosha'));
  const keep = (changes: Record<string, string>) => setParams((now) => ({ ...Object.fromEntries(now), ...changes }), { replace: true, preventScrollReset: true });
  const look = sportLooks[sport];
  const picture = sportLooks[sport === 'other' ? 'swimming' : 'other'];

  return (
    <>
      <title>{t('Trupi365, stërvitje në shqip')}</title>
      <AgeHero chosen={age} onNext={(picked) => { if (picked) keep({ mosha: String(picked) }); setChoosing(true); }} />
      {choosing && (
        <Sheet className="sheet--sports" title={t('Zgjidh sportin tënd')} onClose={() => setChoosing(false)}>
          <SportPicker sport={sport} age={age} onChange={(value) => keep({ sporti: value })} />
        </Sheet>
      )}

      <section id="si" className="section gutter">
        <div className="container halves">
          <WeekPreview />
          <ol className="plain-list">
            {steps.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="promise gutter">
        <div className="container halves">
          <div className="promise__picture" style={{ '--turn': `${look.hue - picture.hue}deg` } as CSSProperties}><img src={picture.image} alt="" width="1200" height="1680" loading="lazy" /></div>
          <div className="promise__text">
            <h2>{t('Trupi yt vendos ritmin')}</h2>
            <ul className="plain-list">
              {promises.map((p) => <li key={p.title}><h3>{p.title}</h3><p>{p.text}</p></li>)}
            </ul>
          </div>
        </div>
      </section>

      {status !== 'in' && (
        <section className="join gutter">
          <h2>{t('Gati për {withName}?', { withName: look.withName })}</h2>
          <p className="lead">{t('Krijo llogarinë dhe vazhdo te qëllimi yt. Falas në fillim.')}</p>
          <Link className="button button--accent button--big" to={`/regjistrohu?${choicesQuery(sport, age)}`}>{t('Regjistrohu falas')}</Link>
          <p><Link to="/hyr">{t('Kam llogari, hyr')}</Link></p>
        </section>
      )}
    </>
  );
}
