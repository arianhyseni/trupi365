import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { ageLooks, clampAge, lookForAge, MAX_AGE, MIN_AGE } from '../data/ageLooks';
import { figures, type Figure } from '../data/figures';
import { FigureStage, useMovement } from './FigureStage';

/** Width of one year on the scale, in pixels. */
const YEAR = 14;
const SECONDS = 60;
const ages = Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => MIN_AGE + i);

const toSports = () => document.getElementById('sporti')?.scrollIntoView();

/** The first screen: slide the number to your age, then train one minute with the figure. */
export function AgeHero() {
  const { status } = useAuth();
  const navigate = useNavigate();
  const [age, setAge] = useState(21);
  /** Seconds left of the minute, 0 when it is done, or null before it starts. */
  const [left, setLeft] = useState<number | null>(null);
  const training = left !== null && left > 0;
  const done = left === 0;
  const look = lookForAge(age);
  const figure = figures[look.exercise] as Figure;
  const movement = useMovement(figure);

  useEffect(() => {
    if (!training) return;
    const end = Date.now() + SECONDS * 1000;
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 200);
    return () => clearInterval(timer);
  }, [training]);

  const choose = (next: number) => {
    setLeft(null);
    setAge(clampAge(next));
  };

  const dragRef = useRef<{ x: number; age: number } | null>(null);
  const drag = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (training) return;
      dragRef.current = { x: e.clientX, age };
      e.currentTarget.setPointerCapture(e.pointerId);
      // The other figures load now, so they are ready when the number reaches them.
      for (const { exercise } of ageLooks) new Image().src = (figures[exercise] as Figure).sheet;
    },
    onPointerMove: (e: PointerEvent) => {
      const from = dragRef.current;
      if (from && Math.abs(e.clientX - from.x) > 4) choose(from.age - (e.clientX - from.x) / YEAR);
    },
    onPointerUp: () => { dragRef.current = null; },
    onPointerCancel: () => { dragRef.current = null; },
  };

  const start = () => {
    setLeft(SECONDS);
    movement.setTime(0);
    movement.setRunning(true);
  };
  const buildWeek = () => (status === 'in' ? navigate('/java-ime') : toSports());

  const [title, text] = training ? [look.exerciseName, 'Ndiq figurën. Nëse të dhemb, ndalo.']
    : done ? ['Një minutë u bë.', 'Java jote mund të nisë nga kjo.']
    : [look.title, look.text];

  return (
    <section className="age-hero" data-age={look.id}>
      <div className="age-hero__stage" {...drag}>
        {!training && <p className="age-hero__hint">Rrëshqit numrin te mosha jote</p>}
        <div className="age-hero__number" aria-hidden={!training} role={training ? 'timer' : undefined}>{training ? left : age}</div>
        <FigureStage figure={figure} movement={movement} label={`Figurë që tregon ushtrimin: ${look.exerciseName}`} />
      </div>
      <div className="age-hero__scale" hidden={training} style={{ '--at': `${(MIN_AGE - age) * YEAR}px` } as CSSProperties} {...drag}>
        <div aria-hidden="true">{ages.map((n) => <i key={n}>{n % 5 === 0 && <b>{n}</b>}</i>)}</div>
        <input type="range" min={MIN_AGE} max={MAX_AGE} value={age} aria-label="Mosha jote" aria-valuetext={`${age} vjeç`} onChange={(e) => choose(Number(e.target.value))} />
      </div>
      <div className="age-hero__text">
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      <div className="age-hero__go">
        {training ? <button type="button" className="button button--big button--quiet" onClick={() => setLeft(null)}>Ndalo</button>
          : done ? <button type="button" className="button button--big button--accent" onClick={buildWeek}>Ndërto javën time</button>
          : <button type="button" className="button button--big button--accent" onClick={start}>{look.button}</button>}
        {!training && (done
          ? <button type="button" className="age-hero__link" onClick={start}>Edhe një minutë</button>
          : <button type="button" className="age-hero__link" onClick={toSports}>Zgjidh sportin tënd</button>)}
      </div>
    </section>
  );
}
