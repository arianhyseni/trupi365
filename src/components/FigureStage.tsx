import { useEffect, useRef, useState } from 'react';
import type { Figure, FigureJoints } from '../data/figures';
import { positionAt, repSeconds, type Phase } from '../lib/movement';
import { olderPicture } from '../lib/pictureFallback';
import { useTheme, type Theme } from '../lib/theme';

const FRAME = { width: 440, height: 550, perRow: 8 };

type Point = [number, number];

/** Body lines, the angles that matter, then the joints on top. */
function drawJoints(c: CanvasRenderingContext2D, joints: FigureJoints, frame: number, blend: number, theme: Theme) {
  const from = joints.frames[frame];
  const to = joints.frames[Math.min(frame + 1, joints.frames.length - 1)];
  const at = (joint: number): Point => {
    const [x, y] = [from[2 * joint], from[2 * joint + 1]];
    return [x + (to[2 * joint] - x) * blend, y + (to[2 * joint + 1] - y) * blend];
  };
  const direction = (center: Point, p: Point) => Math.atan2(p[1] - center[1], p[0] - center[0]);
  // Figures seen from the front show both sides, so their lines are finer.
  const frontView = joints.lines.length > 2;

  const [line, ring, inside] = theme === 'light' ? ['13, 38, 62', '#0d263e', '#fff'] : ['232, 242, 250', '#fff', '#07151f'];
  c.lineCap = c.lineJoin = 'round';
  const drawLines = (lines: number[][], width: number, alpha: number) => {
    c.strokeStyle = `rgba(${line}, ${alpha})`;
    c.lineWidth = width;
    for (const joined of lines) {
      c.beginPath();
      joined.forEach((joint) => c.lineTo(...at(joint)));
      c.stroke();
    }
  };
  drawLines(joints.farLines, 3, 0.5);
  drawLines(joints.lines, frontView ? 3.5 : 4.5, 0.88);

  c.strokeStyle = ring;
  c.lineWidth = 3;
  for (const [center, a, b] of joints.arcs) {
    const p = at(center);
    c.beginPath();
    c.arc(...p, frontView ? 30 : 42, direction(p, at(a)), direction(p, at(b)));
    c.stroke();
  }

  c.fillStyle = inside;
  const drawPoints = (lines: number[][], radius: number) => {
    c.lineWidth = radius / 1.9;
    for (const joint of new Set(lines.flat())) {
      c.beginPath();
      c.arc(...at(joint), radius, 0, 2 * Math.PI);
      c.fill();
      c.stroke();
    }
  };
  drawPoints(joints.farLines, 6);
  drawPoints(joints.lines, frontView ? 6.5 : 8.5);
}

function drawFigure(canvas: HTMLCanvasElement, sheet: HTMLImageElement, joints: FigureJoints, depth: number, theme: Theme, sharp?: boolean) {
  const c = canvas.getContext('2d');
  if (!c) return;
  const exact = depth * (joints.frames.length - 1);
  const position = sharp ? Math.round(exact) : exact;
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
  if (blend > 0) {
    // The body is see-through, so one frame drawn over the other would be darker than a single frame, and the figure would flicker.
    // "lighter" adds the two shares up, which keeps the same opacity all the way.
    c.globalCompositeOperation = 'lighter';
    paint(frame, 1 - blend);
    paint(frame + 1, blend);
    c.globalCompositeOperation = 'source-over';
  } else {
    paint(frame, 1);
  }
  c.globalAlpha = 1;
  drawJoints(c, joints, frame, blend, theme);
}

export type LoadedFigure = { sheet: HTMLImageElement; joints: FigureJoints };

/** Loads the moving picture and its joints. */
export async function loadFigure({ sheet: url, loadJoints }: Figure): Promise<LoadedFigure> {
  const open = async (address: string) => {
    const image = new Image();
    const picture = new Promise((loaded, failed) => { image.onload = loaded; image.onerror = failed; });
    // The still picture shows meanwhile and goes first.
    image.fetchPriority = 'low';
    image.src = address;
    await picture;
    return image;
  };
  const picture = open(url).catch(async (error) => {
    const older = await olderPicture(url);
    if (!older) throw error;
    return open(older);
  });
  const [joints, sheet] = await Promise.all([loadJoints(), picture]);
  return { sheet, joints };
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)');

export interface Movement {
  /** False until the moving picture has loaded. */
  ready: boolean;
  running: boolean;
  setRunning: (running: boolean) => void;
  phase: Phase;
  depth: number;
  setTime: (seconds: number) => void;
  sheet: HTMLImageElement | null;
  joints: FigureJoints | null;
}

/** Loads a figure and runs its clock. Starts at the end of the movement, where the still picture is. */
export function useMovement(figure: Figure): Movement {
  const { tempo } = figure;
  const [{ sheet, joints }, setLoaded] = useState<Pick<Movement, 'sheet' | 'joints'>>({ sheet: null, joints: null });
  const [time, setTime] = useState(tempo.down);
  const [running, setRunning] = useState(() => typeof window === 'undefined' || !reducedMotion().matches);

  useEffect(() => {
    let current = true;
    // If it fails to load, the still picture stays.
    loadFigure(figure).then((loaded) => { if (current) setLoaded(loaded); }, () => {});
    return () => { current = false; };
  }, [figure]);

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
      setTime((t) => (t + seconds) % repSeconds(tempo));
    });
    return () => cancelAnimationFrame(frame);
  }, [running, sheet, tempo]);

  return { ready: sheet !== null, running, setRunning, setTime, sheet, joints, ...positionAt(tempo, time) };
}

export function FigureStage({ figure, movement, label }: { figure: Figure; movement: Pick<Movement, 'sheet' | 'joints' | 'depth'>; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { sheet, joints, depth } = movement;
  const theme = useTheme();

  useEffect(() => {
    if (sheet && joints && canvasRef.current) drawFigure(canvasRef.current, sheet, joints, depth, theme, figure.sharp);
  }, [sheet, joints, depth, theme, figure.sharp]);

  return (
    <div className="movement__stage" role="img" aria-label={label}>
      {/* The still picture shows until the moving one has loaded, or if it never does. */}
      {!sheet && <img src={figure.still} alt={label} width={FRAME.width} height={FRAME.height} fetchPriority="high" />}
      <canvas ref={canvasRef} width={FRAME.width * 2} height={FRAME.height * 2} hidden={!sheet} />
    </div>
  );
}
