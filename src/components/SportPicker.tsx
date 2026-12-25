import { useEffect, useRef, type CSSProperties, type TouchEvent } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { sports, type Sport } from '../account/options';
import { sportLooks } from '../data/sportLooks';

interface Props {
  sport: Sport;
  onChange: (sport: Sport) => void;
}

/** The second screen: swipe between the sports or press their names. */
export function SportPicker({ sport, onChange }: Props) {
  const { status } = useAuth();
  const deckRef = useRef<HTMLDivElement>(null);
  /** The slide we are scrolling to ourselves. Slides passed on the way are not a choice. */
  const targetRef = useRef<number | null>(null);
  const placedRef = useRef(false);
  const index = sports.findIndex((s) => s.value === sport);
  const look = sportLooks[sport];

  useEffect(() => {
    const deck = deckRef.current;
    if (!deck) return;
    const calm = !placedRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    placedRef.current = true;
    if (Math.round(deck.scrollLeft / deck.clientWidth) === index) return;
    targetRef.current = index;
    deck.scrollTo({ left: index * deck.clientWidth, behavior: calm ? 'instant' : 'smooth' });
  }, [index]);

  const onScroll = () => {
    const deck = deckRef.current;
    if (!deck) return;
    const shown = Math.max(0, Math.min(sports.length - 1, Math.round(deck.scrollLeft / deck.clientWidth)));
    if (targetRef.current !== null) {
      if (shown === targetRef.current) targetRef.current = null;
      return;
    }
    if (shown !== index) onChange(sports[shown].value);
  };
  const takeOver = () => { targetRef.current = null; };

  // The names lie over the pictures, so a swipe that starts on them is passed on by hand.
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: TouchEvent) => { touchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e: TouchEvent) => {
    const from = touchRef.current;
    touchRef.current = null;
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from.x;
    const dy = e.changedTouches[0].clientY - from.y;
    const next = sports[index - Math.sign(dx)];
    if (next && Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) onChange(next.value);
  };

  return (
    <section id="sporti" className="picker">
      <h2>Zgjidh sportin tënd</h2>
      <div className="picker__stage">
        <div className="picker__names" role="group" aria-label="Sporti" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          {sports.map((s) => (
            <button key={s.value} type="button" aria-pressed={s.value === sport} aria-label={s.label} onClick={() => onChange(s.value)}>{sportLooks[s.value].shortName ?? s.label}</button>
          ))}
        </div>
        <div className="picker__deck" ref={deckRef} tabIndex={0} role="group" aria-label="Sportet, rrëshqit majtas ose djathtas" onScroll={onScroll} onPointerDown={takeOver} onWheel={takeOver}>
          {sports.map((s) => {
            const { image, alt, muscles, place, whole } = sportLooks[s.value];
            const size = { '--size': place.height, '--size-wide': place.wideHeight, '--top': place.top, '--widest': place.widest, '--label-left': place.label.left, '--label-right': place.label.right, '--label-top': place.label.top } as CSSProperties;
            return (
              <div key={s.value} className="picker__slide" style={size}>
                <div className={whole ? 'picker__figure' : 'picker__figure picker__figure--fade'}>
                  <img src={image} alt={alt} width="900" height="1125" />
                </div>
                <p className="picker__label">Punojnë<b>{muscles}</b></p>
              </div>
            );
          })}
        </div>
      </div>
      <p className="picker__text" aria-live="polite">{look.text}</p>
      <div className="picker__go">
        {status === 'in' ? (
          <Link className="button button--accent button--big" to="/java-ime" state={{ sport }}>Hap javën time</Link>
        ) : (
          <>
            <Link className="button button--accent button--big" to={`/regjistrohu?sporti=${sport}`}>Vazhdo me {look.withName}</Link>
            <p>Ke llogari? <Link to="/hyr">Hyr</Link></p>
          </>
        )}
      </div>
    </section>
  );
}
