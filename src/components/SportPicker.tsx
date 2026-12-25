import { useId, useState, type CSSProperties, type PointerEvent } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { choicesQuery, sports, type Sport } from '../account/options';
import { sportLooks } from '../data/sportLooks';
import { t } from '../i18n';
import { Rich } from './Rich';

interface Props {
  sport: Sport;
  /** The age from the first page goes along to sign-up. */
  age: number | null;
  onChange: (sport: Sport) => void;
}

/** Each sport's part of the wheel, in degrees. The first one is at the top. */
const PART = 360 / sports.length;
/** Middle of the ring with the names, and the space inside it, in the units of the drawing. */
const RING = 146;
const INSIDE = 110;

/** An arc around the middle of the wheel, clockwise from the top, or back when the end comes first. */
function arc(from: number, to: number, radius: number): string {
  const at = (angle: number) => [radius * Math.sin((angle * Math.PI) / 180), -radius * Math.cos((angle * Math.PI) / 180)].map((n) => n.toFixed(2)).join(' ');
  return `M${at(from)} A${radius} ${radius} 0 0 ${to > from ? 1 : 0} ${at(to)}`;
}

/** Names in the lower half are written the other way round, so nobody has to read upside down. */
const nameLine = (middle: number) => (middle > 90 && middle < 270 ? arc(middle + 28, middle - 28, RING + 6) : arc(middle - 28, middle + 28, RING - 6));

/** Inside the window that slides up: a wheel with the sports, and the equipment of the chosen one in the middle. */
export function SportPicker({ sport, age, onChange }: Props) {
  const { status } = useAuth();
  const id = useId();
  const index = sports.findIndex((s) => s.value === sport);
  const [turn, setTurn] = useState(index * PART);
  const [dragging, setDragging] = useState(false);

  const choose = (next: number) => {
    if (next === index) return;
    // The pointer takes the shorter way round.
    setTurn((now) => now + ((((next * PART - now) % 360) + 540) % 360) - 180);
    onChange(sports[next].value);
  };

  /** Press a sport, or slide a finger around the wheel. */
  const follow = (e: PointerEvent<SVGSVGElement>, inner: number) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    if (Math.hypot(x, y) < (inner / 360) * box.width) return false;
    const angle = (Math.atan2(x, -y) * 180) / Math.PI + 360;
    choose(Math.round(angle / PART) % sports.length);
    return true;
  };

  return (
    <div className="picker">
      <div className="dial">
        <svg
          viewBox="-180 -180 360 360" aria-hidden="true"
          onPointerDown={(e) => { if (follow(e, INSIDE)) { e.currentTarget.setPointerCapture(e.pointerId); setDragging(true); } }}
          onPointerMove={(e) => { if (dragging) follow(e, 40); }}
          onPointerUp={() => setDragging(false)} onPointerCancel={() => setDragging(false)}
        >
          {sports.map((s, i) => (
            <g key={s.value} data-on={s.value === sport} style={{ '--own': sportLooks[s.value].hue } as CSSProperties}>
              <path className="dial__part" d={arc(i * PART - 28.4, i * PART + 28.4, RING)} />
              <path id={`${id}${i}`} fill="none" d={nameLine(i * PART)} />
              <text textAnchor="middle"><textPath href={`#${id}${i}`} startOffset="50%">{sportLooks[s.value].shortName ?? s.label}</textPath></text>
            </g>
          ))}
          <circle className="dial__marks" r="108" pathLength="360" />
          <path className="dial__pointer" d="M-9 -107 L9 -107 L0 -118 Z" style={{ rotate: `${turn}deg` }} />
        </svg>
        {/* All six are there from the start, so the next one appears at once. */}
        {sports.map((s) => <img key={s.value} src={sportLooks[s.value].alone} alt="" width="560" height="560" data-shown={s.value === sport} />)}
        {/* The same choice for the keyboard and screen readers. */}
        <fieldset className="visually-hidden">
          <legend>{t('Sporti')}</legend>
          {sports.map((s, i) => <label key={s.value}><input type="radio" name={id} checked={s.value === sport} onChange={() => choose(i)} />{s.label}</label>)}
        </fieldset>
      </div>
      {/* The texts lie on top of each other, so the wheel keeps its place. */}
      <div className="picker__texts" aria-live="polite">
        {sports.map((s) => <p key={s.value} data-shown={s.value === sport}>{sportLooks[s.value].text}</p>)}
      </div>
      <div className="picker__go">
        {status === 'in' ? (
          <Link className="button button--big button--glass" to="/java-ime" state={{ sport }}>{t('Hap javën time')}</Link>
        ) : (
          <>
            <Link className="button button--big button--glass" to={`/regjistrohu?${choicesQuery(sport, age)}`}>{t('Vazhdo me {withName}', { withName: sportLooks[sport].withName })}</Link>
            <p><Rich text="Ke llogari? <a>Hyr</a>" tags={{ a: <Link to="/hyr" /> }} /></p>
          </>
        )}
      </div>
    </div>
  );
}
