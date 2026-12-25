import { useState, type CSSProperties } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { toSport } from '../account/options';
import { AgeHero } from '../components/AgeHero';
import { Sheet } from '../components/Sheet';
import { SportPicker } from '../components/SportPicker';
import { WeekPreview } from '../components/WeekPreview';
import { sportLooks } from '../data/sportLooks';
import { useSportColor } from '../lib/useSportColor';

const steps = [
  { title: 'Zgjedh sportin', text: 'Mund ta ndryshosh kurdo.' },
  { title: 'Krijon llogarinë', text: 'Përgjigjet ruhen vetëm për ty.' },
  { title: 'Na tregon qëllimin dhe shëndetin', text: 'Çfarë do të arrish, ku stërvitesh dhe për çfarë duhet pasur kujdes.' },
  { title: 'Merr javën tënde', text: 'Ushtrimet, seritë dhe përsëritjet, ditë pas dite.' },
];

const promises = [
  { title: 'Kërcen vetëm nëse do', text: 'Javët në shtëpi janë pa kërcime, për gjunjët dhe për fqinjët poshtë.' },
  { title: 'Shëndeti së pari', text: 'Disa pyetje të shkurtra para ditës së parë.' },
  { title: 'Në shtëpi, në palestër ose në pishinë', text: 'Java ndjek vendin ku stërvitesh dhe ditët që ke.' },
  { title: 'Me specialist, jo me hamendje', text: 'Ushtrimet dhe programet i kontrollon një specialist i forcës dhe kondicionit, me përvojë edhe në not.' },
];

export function HomePage() {
  const { status } = useAuth();
  // The choice is in the address, so Back and refresh keep it.
  const [params, setParams] = useSearchParams();
  // Sign-up sends people without a sport back here, to /#sporti.
  const [choosing, setChoosing] = useState(useLocation().hash === '#sporti');
  const sport = toSport(params.get('sporti')) ?? 'fitness';
  useSportColor(sport);
  const look = sportLooks[sport];
  const picture = sportLooks[sport === 'other' ? 'swimming' : 'other'];

  return (
    <>
      <title>Trupi365, stërvitje në shqip</title>
      <AgeHero onNext={() => setChoosing(true)} />
      {choosing && (
        <Sheet className="sheet--sports" title="Zgjidh sportin tënd" onClose={() => setChoosing(false)}>
          <SportPicker sport={sport} onChange={(value) => setParams({ sporti: value }, { replace: true, preventScrollReset: true })} />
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
            <h2>Trupi yt vendos ritmin</h2>
            <ul className="plain-list">
              {promises.map((p) => <li key={p.title}><h3>{p.title}</h3><p>{p.text}</p></li>)}
            </ul>
          </div>
        </div>
      </section>

      {status !== 'in' && (
        <section className="join gutter">
          <h2>Gati për {look.withName}?</h2>
          <p className="lead">Krijo llogarinë dhe vazhdo te qëllimi yt. Falas në fillim.</p>
          <Link className="button button--accent button--big" to={`/regjistrohu?sporti=${sport}`}>Regjistrohu falas</Link>
          <p><Link to="/hyr">Kam llogari, hyr</Link></p>
        </section>
      )}
    </>
  );
}
