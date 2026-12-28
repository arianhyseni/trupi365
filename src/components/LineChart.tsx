import { useState } from 'react';
import { formatDate } from '../lib/date';
import { daysBetween } from '../lib/goal';

export interface Point {
  /** yyyy-mm-dd */
  date: string;
  value: number;
}

interface Props {
  /** Oldest first. */
  points: Point[];
  /** What the line shows, for screen readers. */
  label: string;
  /** The value with its unit. */
  text: (value: number) => string;
  /** The day or week of a point. */
  when: (date: string) => string;
}

const [WIDTH, HEIGHT, TOP, BOTTOM, SIDE] = [390, 190, 16, 168, 12];

/** One value over time. A finger or the arrow keys go along the line, and the chosen point stands above it in numbers. */
export function LineChart({ points, label, text, when }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  const last = points.length - 1;
  if (last < 0) return null;
  const at = Math.min(picked ?? last, last);
  const chosen = points[at];
  const days = points.map((p) => daysBetween(points[0].date, p.date));
  const all = points.map((p) => p.value);
  const [low, high] = [Math.min(...all), Math.max(...all)];
  const x = (i: number) => SIDE + (days[last] ? days[i] / days[last] : last ? i / last : 0.5) * (WIDTH - 2 * SIDE);
  const y = (value: number) => (high === low ? (TOP + BOTTOM) / 2 : TOP + ((high - value) / (high - low)) * (BOTTOM - TOP));
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');
  const nearest = (place: number) => points.reduce((best, _, i) => (Math.abs(x(i) - place) <= Math.abs(x(best) - place) ? i : best), 0);

  return (
    <div className="chart">
      <p className="chart__chosen" aria-live="polite"><b>{text(chosen.value)}</b><span>{when(chosen.date)}</span></p>
      {last > 0 && (
        <div className="chart__plot">
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
            <path className="chart__area" d={`${line}V${HEIGHT}H${SIDE}Z`} />
            <path className="chart__guide" d={`M${x(at)} ${TOP - 10}V${HEIGHT}`} />
            <path className="chart__line" d={line} />
            <circle className="chart__point" cx={x(at)} cy={y(chosen.value)} r="7" />
          </svg>
          {/* The whole chart is a slider that can't be seen, so fingers, mice and keys all work. */}
          <input
            type="range" min={0} max={WIDTH} step={1} value={Math.round(x(at))} aria-label={label} aria-valuetext={`${when(chosen.date)}: ${text(chosen.value)}`}
            onChange={(e) => setPicked(nearest(Number(e.target.value)))}
            onKeyDown={(e) => {
              const way = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
              if (!way) return;
              e.preventDefault();
              setPicked(Math.min(last, Math.max(0, at + way)));
            }}
          />
          <p className="chart__ends" aria-hidden="true"><span>{formatDate(points[0].date)}</span><span>{formatDate(points[last].date)}</span></p>
        </div>
      )}
    </div>
  );
}
