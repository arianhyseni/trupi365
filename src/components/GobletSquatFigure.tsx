import { useEffect, useRef, useState } from 'react';
import sheetUrl from '../assets/figures/goblet-squat.webp';
import stillUrl from '../assets/figures/goblet-squat-still.webp';
import joints from '../data/gobletSquatJoints.json';
import { positionAt, repSeconds, timeForDepth, type Phase, type Tempo } from '../lib/movement';

/** The picture file holds all frames, from standing to the bottom, in rows of 8. */
const FRAME = { width: 440, height: 550, perRow: 8 };
const LAST_FRAME = joints.frames.length - 1;

/** Same tempo as the written steps. */
const TEMPO: Tempo = { down: 3, hold: 1, up: 1, rest: 1 };
const BOTTOM = TEMPO.down;

const phaseNames: Record<Phase, string> = {
  down: 'Ulja, 3 sekonda',
  hold: 'Ndalo poshtë, 1 sekondë',
  up: 'Ngritja, 1 sekondë',
  rest: 'Lart, merr frymë',
};

type Point = [number, number];

/** Body lines, the hip and knee angles, then the joints on top. */
function drawJoints(c: CanvasRenderingContext2D, frame: number, blend: number) {
  const from = joints.frames[frame];
  const to = joints.frames[Math.min(frame + 1, LAST_FRAME)];
  const at = (joint: number): Point => {
    const [x, y] = [from[2 * joint], from[2 * joint + 1]];
    return [x + (to[2 * joint] - x) * blend, y + (to[2 * joint + 1] - y) * blend];
  };
  const direction = (center: Point, p: Point) => Math.atan2(p[1] - center[1], p[0] - center[0]);

  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = 'rgba(232, 242, 250, 0.88)';
  c.lineWidth = 4.5;
  for (const line of joints.lines) {
    c.beginPath();
    line.forEach((joint) => c.lineTo(...at(joint)));
    c.stroke();
  }
  c.strokeStyle = '#fff';
  c.lineWidth = 3;
  for (const [center, a, b] of joints.arcs) {
    const p = at(center);
    c.beginPath();
    c.arc(...p, 42, direction(p, at(a)), direction(p, at(b)));
    c.stroke();
  }
  c.fillStyle = '#07151f';
  c.lineWidth = 4.5;
  for (const joint of new Set(joints.lines.flat())) {
    c.beginPath();
    c.arc(...at(joint), 8.5, 0, 2 * Math.PI);
    c.fill();
    c.stroke();
  }
}

function drawFigure(canvas: HTMLCanvasElement, sheet: HTMLImageElement, depth: number) {
  const c = canvas.getContext('2d');
  if (!c) return;
  const position = depth * LAST_FRAME;
  const frame = Math.floor(position);
  const blend = position - frame;
  const paint = (n: number, alpha: number) => {
    c.globalAlpha = alpha;
    c.drawImage(
      sheet, (n % FRAME.perRow) * FRAME.width, Math.floor(n / FRAME.perRow) * FRAME.height, FRAME.width, FRAME.height,
      0, 0, FRAME.width, FRAME.height,
    );
  };
  c.setTransform(canvas.width / FRAME.width, 0, 0, canvas.height / FRAME.height, 0, 0);
  c.clearRect(0, 0, FRAME.width, FRAME.height);
  paint(frame, 1);
  if (blend > 0.02) {
    // Fades to the next frame inside the body, then fills in the edge it moves into.
    c.globalCompositeOperation = 'source-atop';
    paint(frame + 1, blend);
    c.globalCompositeOperation = 'destination-over';
    paint(frame + 1, blend);
    c.globalCompositeOperation = 'source-over';
  }
  c.globalAlpha = 1;
  drawJoints(c, frame, blend);
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)');

export function GobletSquatFigure() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sheet, setSheet] = useState<HTMLImageElement | null>(null);
  const [time, setTime] = useState(BOTTOM);
  const [running, setRunning] = useState(() => !reducedMotion().matches);
  const { phase, depth } = positionAt(TEMPO, time);

  useEffect(() => {
    const image = new Image();
    image.onload = () => setSheet(image);
    image.src = sheetUrl;
    return () => { image.onload = null; };
  }, []);

  useEffect(() => {
    const query = reducedMotion();
    const stop = () => { if (query.matches) setRunning(false); };
    query.addEventListener('change', stop);
    return () => query.removeEventListener('change', stop);
  }, []);

  useEffect(() => {
    if (!running || !sheet) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      frame = requestAnimationFrame(step);
      const seconds = Math.max(0, Math.min(now - last, 60)) / 1000;
      last = now;
      setTime((t) => (t + seconds) % repSeconds(TEMPO));
    });
    return () => cancelAnimationFrame(frame);
  }, [running, sheet]);

  useEffect(() => {
    if (sheet && canvasRef.current) drawFigure(canvasRef.current, sheet, depth);
  }, [sheet, depth]);

  return (
    <div className="movement">
      <div className="movement__stage" role="img" aria-label="Figurë që tregon uljen me peshë në gjoks, me pikat e nyjave dhe këndet e ijeve dhe të gjurit">
        {/* The still picture shows until the moving one has loaded, or if it never does. */}
        {!sheet && <img src={stillUrl} alt="" width={FRAME.width} height={FRAME.height} />}
        <canvas ref={canvasRef} width={FRAME.width * 2} height={FRAME.height * 2} hidden={!sheet} />
      </div>
      <p className="movement__phase">{sheet ? phaseNames[phase] : 'Po hapet lëvizja…'}</p>
      <div className="movement__controls">
        <button type="button" className="button button--quiet" disabled={!sheet} onClick={() => setRunning(!running)}>{running ? 'Ndalo' : 'Luaj'}</button>
        <input
          type="range"
          min="0"
          max="100"
          value={Math.round(depth * 100)}
          disabled={!sheet}
          aria-label="Thellësia e uljes"
          onChange={(e) => { setRunning(false); setTime(timeForDepth(TEMPO, Number(e.target.value) / 100)); }}
        />
      </div>
    </div>
  );
}
