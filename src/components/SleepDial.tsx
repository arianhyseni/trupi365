import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import moon from '../assets/objects/moon.webp';
import { moveClock } from '../lib/sleep';
import { t } from '../i18n';
import { Icon } from './Icon';

/** The half circle goes from 19:00 on the left to 11:00 on the right. */
const FIRST = 19 * 60;
const LENGTH = 16 * 60;
const [WIDTH, HEIGHT, CENTER_X, CENTER_Y, RADIUS] = [1000, 670, 500, 540, 420];
/** The shortest night that can be set here, in minutes. */
const SHORTEST = 60;

const placeOf = (clock: string) => {
  const from = (Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3)) - FIRST + 24 * 60) % (24 * 60);
  // A time in the day stands at the nearer end.
  return from <= LENGTH ? from : from < LENGTH + 4 * 60 ? LENGTH : 0;
};
const clockAt = (place: number) => {
  const at = (FIRST + place) % (24 * 60);
  return `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`;
};
const pointAt = (place: number, radius = RADIUS) => {
  const angle = Math.PI * (1 - place / LENGTH);
  return { x: CENTER_X + radius * Math.cos(angle), y: CENTER_Y - radius * Math.sin(angle) };
};

interface Props {
  asleep: string;
  awake: string;
  onChange: (asleep: string, awake: string) => void;
}

/** The night as a way over the moon. The bed and the sun slide along it. */
export function SleepDial({ asleep, awake, onChange }: Props) {
  const dial = useRef<HTMLDivElement>(null);
  const [from, to] = [placeOf(asleep), placeOf(awake)];
  const [a, b] = [pointAt(from), pointAt(to)];

  const hand = (kind: 'asleep' | 'awake') => {
    const [clock, place, name] = kind === 'asleep' ? [asleep, from, t('Më zuri gjumi')] as const : [awake, to, t('U zgjova')] as const;
    const move = (next: number) => {
      const at = clockAt(kind === 'asleep' ? Math.min(Math.max(0, next), to - SHORTEST) : Math.max(Math.min(LENGTH, next), from + SHORTEST));
      if (at !== clock) onChange(kind === 'asleep' ? at : asleep, kind === 'awake' ? at : awake);
    };
    const slide = (e: PointerEvent<HTMLDivElement>) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const box = dial.current!.getBoundingClientRect();
      const x = ((e.clientX - box.left) / box.width) * WIDTH - CENTER_X;
      const y = CENTER_Y - ((e.clientY - box.top) / box.height) * HEIGHT;
      const angle = Math.atan2(Math.max(0, y), x);
      move(Math.round(((1 - angle / Math.PI) * LENGTH) / 15) * 15);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const by = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 }[e.key] as 15 | -15 | undefined;
      if (!by) return;
      e.preventDefault();
      move(placeOf(moveClock(clock, by)));
    };
    const { x, y } = kind === 'asleep' ? a : b;
    return (
      <div
        className="sleep-dial__hand" data-kind={kind} style={{ left: `${(x / WIDTH) * 100}%`, top: `${(y / HEIGHT) * 100}%` } as CSSProperties}
        role="slider" tabIndex={0} aria-label={name} aria-valuemin={0} aria-valuemax={LENGTH} aria-valuenow={place} aria-valuetext={clock}
        onPointerDown={(e) => { if (!e.button) e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={slide} onKeyDown={onKeyDown}
      >
        <Icon name={kind === 'asleep' ? 'bed' : 'sun'} />
        <p aria-hidden="true"><span>{name}</span><b>{clock}</b></p>
      </div>
    );
  };

  return (
    <div className="sleep-dial" ref={dial}>
      <img src={moon} alt="" />
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
        <path d={`M${CENTER_X - RADIUS} ${CENTER_Y}A${RADIUS} ${RADIUS} 0 0 1 ${CENTER_X + RADIUS} ${CENTER_Y}`} />
        {Array.from({ length: 7 }, (_, i) => {
          const [near, far] = [pointAt((i + 1) * 120, RADIUS - 48), pointAt((i + 1) * 120, RADIUS - 68)];
          return <line key={i} x1={near.x} y1={near.y} x2={far.x} y2={far.y} />;
        })}
        <path className="sleep-dial__night" d={`M${a.x} ${a.y}A${RADIUS} ${RADIUS} 0 0 1 ${b.x} ${b.y}`} />
      </svg>
      {hand('asleep')}
      {hand('awake')}
    </div>
  );
}
