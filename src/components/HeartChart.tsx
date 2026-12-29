import { useState } from 'react';
import { zoneMinutes, zoneOf, zones, type Zone } from '../lib/watch';
import { t } from '../i18n';

const [WIDTH, HEIGHT, TOP, BOTTOM, SIDE, LIMITS] = [390, 190, 16, 168, 12, 34];

const zoneNames: Record<Zone, string> = { easy: t('E lehtë'), moderate: t('Mesatare'), hard: t('E fortë') };

const sentence = (parts: (string | null | false)[]) => parts.filter((part) => part).map((part, i) => (i ? String(part).toLowerCase() : part)).join(', ');

interface Props {
  /** One number for each minute, empty where the watch has none. */
  heart: (number | null)[];
  /** Null for members whose heart rate can't be judged by age. */
  limits: { moderate: number; hard: number } | null;
}

/** The heart rate during a workout. A finger or the arrow keys go along the line, and the chosen minute stands above it. */
export function HeartChart({ heart, limits }: Props) {
  const points = heart.flatMap((bpm, minute) => (bpm === null ? [] : [{ bpm, minute }]));
  const [picked, setPicked] = useState<number | null>(null);
  const highest = points.reduce((best, p, i) => (p.bpm > points[best].bpm ? i : best), 0);
  if (points.length < 2) return null;
  const at = picked ?? highest;
  const chosen = points[at];
  const all = points.map((p) => p.bpm);
  const [low, high] = [Math.min(...all) - 5, Math.max(...all) + 5];
  const y = (bpm: number) => TOP + ((high - bpm) / (high - low)) * (BOTTOM - TOP);
  const shown = limits ? (['moderate', 'hard'] as const).filter((name) => limits[name] > low && limits[name] < high) : [];
  // The numbers of the limits get a place of their own, so the line never crosses them.
  const right = WIDTH - (shown.length ? LIMITS + 8 : SIDE);
  const x = (minute: number) => SIDE + (minute / (heart.length - 1)) * (right - SIDE);
  // Where the watch has nothing for more than 3 minutes, the line stops.
  const line = points.map((p, i) => `${i && p.minute - points[i - 1].minute <= 3 ? 'L' : 'M'}${x(p.minute).toFixed(1)} ${y(p.bpm).toFixed(1)}`).join('');
  const nearest = (place: number) => points.reduce((best, p, i) => (Math.abs(x(p.minute) - place) <= Math.abs(x(points[best].minute) - place) ? i : best), 0);
  const where = t('Minuta {minute}', { minute: chosen.minute + 1 });
  const zone = limits && zoneNames[zoneOf(chosen.bpm, limits)];

  return (
    <div className="chart">
      <p className="chart__chosen" aria-live="polite"><b>{chosen.bpm} {t('rrahje në minutë')}</b><span>{sentence([picked === null && t('Më e larta'), where, zone])}</span></p>
      <div className="chart__plot">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
          {shown.map((name) => <path key={name} className="chart__limit" d={`M${SIDE} ${y(limits![name]).toFixed(1)}H${right}`} />)}
          <path className="chart__guide" d={`M${x(chosen.minute)} ${TOP - 10}V${HEIGHT}`} />
          <path className="chart__line" d={line} />
          {shown.map((name) => <text key={name} className="chart__name" x={WIDTH} y={y(limits![name]) + 5} textAnchor="end">{limits![name]}</text>)}
          <circle className="chart__point" cx={x(chosen.minute)} cy={y(chosen.bpm)} r="7" />
        </svg>
        <input
          type="range" min={0} max={WIDTH} step={1} value={Math.round(x(chosen.minute))} aria-label={t('Rrahjet e zemrës')} aria-valuetext={sentence([where, `${chosen.bpm} ${t('rrahje në minutë')}`, zone])}
          onChange={(e) => setPicked(nearest(Number(e.target.value)))}
          onKeyDown={(e) => {
            const way = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
            if (!way) return;
            e.preventDefault();
            setPicked(Math.min(points.length - 1, Math.max(0, at + way)));
          }}
        />
        <p className="chart__ends" aria-hidden="true"><span>{t('Fillimi')}</span><span>{heart.length}{'\u00a0'}min</span></p>
      </div>
    </div>
  );
}

/** How long the heart was in each zone. */
export function ZoneRows({ heart, limits }: { heart: Props['heart']; limits: NonNullable<Props['limits']> }) {
  const minutes = zoneMinutes(heart, limits);
  const most = Math.max(1, ...Object.values(minutes));
  const range = { easy: t('nën {bpm} rrahje', { bpm: limits.moderate }), moderate: t('{from} deri {to} rrahje', { from: limits.moderate, to: limits.hard - 1 }), hard: t('nga {bpm} rrahje', { bpm: limits.hard }) };
  return (
    <ul className="zones">
      {zones.map((zone) => (
        <li key={zone} data-zone={zone}>
          <span><b>{zoneNames[zone]}</b><small>{range[zone]}</small></span>
          <i style={{ width: `${(minutes[zone] / most) * 100}%` }} />
          <b>{minutes[zone]}{'\u00a0'}min</b>
        </li>
      ))}
    </ul>
  );
}
