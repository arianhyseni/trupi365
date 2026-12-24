import { useEffect, useState } from 'react';
import { depthAt, REP_SECONDS, squatPose, timeForDepth, type Point } from '../lib/squat';

const FRAME_MS = 32;

const round = (v: number) => Math.round(v * 10) / 10;
const line = (...points: Point[]) => 'M' + points.map(([x, y]) => `${round(x)} ${round(y)}`).join(' L');

/** A small arc at `center` that marks the angle between the directions to `a` and `b`. */
function angleArc(center: Point, a: Point, b: Point, radius: number) {
  const toward = (p: Point): Point => {
    const distance = Math.hypot(p[0] - center[0], p[1] - center[1]);
    return [center[0] + ((p[0] - center[0]) * radius) / distance, center[1] + ((p[1] - center[1]) * radius) / distance];
  };
  const [from, to] = [toward(a), toward(b)];
  const cross = (a[0] - center[0]) * (b[1] - center[1]) - (a[1] - center[1]) * (b[0] - center[0]);
  return `M${round(from[0])} ${round(from[1])} A${radius} ${radius} 0 0 ${cross > 0 ? 1 : 0} ${round(to[0])} ${round(to[1])}`;
}

const weightPath = line(...Array.from({ length: 11 }, (_, i) => squatPose(i / 10).hand));

function phaseName(time: number) {
  if (time < 3) return 'Ulja, 3 sekonda';
  if (time < 4) return 'Ndalo poshtë, 1 sekondë';
  if (time < 5) return 'Ngritja, 1 sekondë';
  return 'Lart, merr frymë';
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)');

export function SquatFigure() {
  const [time, setTime] = useState(2.4);
  const [running, setRunning] = useState(() => !reducedMotion().matches);

  useEffect(() => {
    const query = reducedMotion();
    const stop = () => { if (query.matches) setRunning(false); };
    query.addEventListener('change', stop);
    return () => query.removeEventListener('change', stop);
  }, []);

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      frame = requestAnimationFrame(step);
      if (now - last < FRAME_MS) return;
      const seconds = Math.min(now - last, 60) / 1000;
      last = now;
      setTime((t) => (t + seconds) % REP_SECONDS);
    });
    return () => cancelAnimationFrame(frame);
  }, [running]);

  const depth = depthAt(time);
  const p = squatPose(depth);
  const [hx, hy] = p.hand;

  return (
    <div className="movement">
      <div className="movement__top">
        <b>{running ? phaseName(time) : 'Ndalur'}</b>
        <span>Pamje anash. Tërhiqe rrëshqitësin për ta ndalur.</span>
      </div>
      <svg viewBox="-40 0 400 316" role="img" aria-label="Vizatim teknik i uljes, me këndet e gjurit dhe të ijeve" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-40 299 H360" stroke="#5F6C73" strokeWidth="2" />
        <path d={weightPath} stroke="#C9D1D5" strokeWidth="1.5" strokeDasharray="2 6" />
        <path d={line(p.ankle, p.knee, p.hip)} stroke="#333E44" strokeWidth="30" />
        <path d={line(p.hip, p.shoulder)} stroke="#333E44" strokeWidth="40" />
        <circle cx={p.head[0]} cy={p.head[1]} r="19" fill="#333E44" stroke="#C9D1D5" strokeWidth="2.5" />
        <path d={line([p.ankle[0] - 8, 295], [p.ankle[0] + 30, 295])} stroke="#C9D1D5" strokeWidth="5" />
        <path d={line(p.ankle, p.knee)} stroke="#C9D1D5" strokeWidth="5" />
        <path d={line(p.knee, p.hip)} stroke="#FF6022" strokeWidth="8" />
        <path d={line(p.hip, p.shoulder)} stroke="#C9D1D5" strokeWidth="5" />
        <path d={line(p.shoulder, p.elbow, p.hand)} stroke="#C9D1D5" strokeWidth="4" />
        <path d={line([hx, hy - 12], [hx, hy + 16])} stroke="#FFFFFF" strokeWidth="5" />
        <path d={`${line([hx - 12, hy - 14], [hx + 12, hy - 14])} ${line([hx - 12, hy + 18], [hx + 12, hy + 18])}`} stroke="#FFFFFF" strokeWidth="11" strokeLinecap="butt" />
        <path d={angleArc(p.knee, p.ankle, p.hip, 24)} stroke="#FFFFFF" strokeWidth="2" />
        <path d={angleArc(p.hip, p.knee, p.shoulder, 24)} stroke="#FFFFFF" strokeWidth="2" />
        {[p.ankle, p.knee, p.hip, p.shoulder, p.elbow].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="5.5" fill="#161C1F" stroke="#FFFFFF" strokeWidth="2.5" />
        ))}
      </svg>
      <div className="movement__controls">
        <button type="button" className="button button--accent" onClick={() => setRunning(!running)}>{running ? 'Ndalo' : 'Luaj'}</button>
        <input
          type="range"
          min="0"
          max="100"
          value={Math.round(depth * 100)}
          aria-label="Thellësia e uljes"
          onChange={(e) => { setRunning(false); setTime(timeForDepth(Number(e.target.value) / 100)); }}
        />
      </div>
      <dl className="movement__facts">
        <div><dt>Gjuri</dt><dd>{p.kneeAngle}°</dd></div>
        <div><dt>Ijet</dt><dd>{p.hipAngle}°</dd></div>
        <div><dt>Tempo</dt><dd>3-1-1</dd></div>
      </dl>
    </div>
  );
}
