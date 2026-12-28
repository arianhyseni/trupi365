import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { valueAt, type TapeScale } from '../lib/tape';

/** Distance between two marks, in pixels. */
const MARK = 15;
/** Marks drawn on each side of the middle. */
const AROUND = 26;
/** How long the tape keeps rolling after a quick slide, in milliseconds. */
const ROLL = 260;

interface Props {
  scale: TapeScale;
  /** What the number shows. It can be empty or half typed. */
  text: string;
  /** The same as a number, or null while it can't be used. */
  value: number | null;
  unit: string;
  label: string;
  format: (value: number) => string;
  inputMode: 'decimal' | 'numeric';
  placeholder?: string;
  /** This one still needs a value. */
  wrong?: boolean;
  /** The number can't be typed, so no keyboard opens. */
  chosenOnly?: boolean;
  onChange: (text: string) => void;
}

/** A measuring tape to slide under one big number. A tap on the number types it instead. */
export function Tape({ scale, text, value, unit, label, format, inputMode, placeholder = '–', wrong, chosenOnly, onChange }: Props) {
  const { step, long, goal } = scale;
  const input = useRef<HTMLInputElement>(null);
  /** Where the tape stands while a finger moves it or it rolls, in marks. */
  const [moving, setMoving] = useState<number | null>(null);
  const place = moving ?? (value ?? scale.start) / step;
  const drag = useRef<{ x: number; place: number; moved: boolean; lastX: number; lastTime: number; speed: number } | null>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const last = Math.floor(scale.max / step);
  const first = Math.ceil(scale.min / step);
  const inside = (to: number) => Math.min(last, Math.max(first, to));

  const move = (to: number) => {
    setMoving(inside(to));
    const next = format(valueAt(scale, to));
    if (next !== text) onChange(next);
  };

  /** Rolls to a mark and stops there. The number counts from the start, so nobody has to wait. */
  const roll = (from: number, to: number) => {
    const end = Math.round(inside(to));
    onChange(format(valueAt(scale, end)));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setMoving(null);
    const began = performance.now();
    const next = (now: number) => {
      const part = Math.min(1, (now - began) / (ROLL + Math.min(500, Math.abs(end - from) * 25)));
      setMoving(part < 1 ? from + (end - from) * (1 - (1 - part) ** 3) : null);
      if (part < 1) frame.current = requestAnimationFrame(next);
    };
    frame.current = requestAnimationFrame(next);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return;
    cancelAnimationFrame(frame.current);
    setMoving(place);
    drag.current = { x: e.clientX, place, moved: false, lastX: e.clientX, lastTime: e.timeStamp, speed: 0 };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    if (!from) return;
    if (!from.moved) {
      if (Math.abs(e.clientX - from.x) < 5) return;
      from.moved = true;
      // Only now, so that a tap still reaches the number.
      e.currentTarget.setPointerCapture(e.pointerId);
      input.current?.blur();
    }
    const time = e.timeStamp - from.lastTime;
    if (time > 0) from.speed = from.speed * 0.4 + ((from.lastX - e.clientX) / time) * 0.6;
    from.lastX = e.clientX;
    from.lastTime = e.timeStamp;
    move(from.place - (e.clientX - from.x) / MARK);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    drag.current = null;
    if (!from) return;
    if (from.moved) {
      // A finger that rested before it let go stops the tape where it is.
      const speed = e.timeStamp - from.lastTime > 60 ? 0 : from.speed;
      return roll(place, place + (speed * 170) / MARK);
    }
    if (e.target === input.current && !chosenOnly) return setMoving(null);
    const box = e.currentTarget.getBoundingClientRect();
    roll(place, place + (e.clientX - box.left - box.width / 2) / MARK);
  };
  const onPointerCancel = () => {
    if (drag.current) setMoving(null);
    drag.current = null;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') return e.currentTarget.blur();
    const way = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (!way) return;
    e.preventDefault();
    onChange(format(valueAt(scale, value === null ? place : place + way)));
  };

  const middle = Math.round(place);
  const marks = Array.from({ length: AROUND * 2 + 1 }, (_, i) => middle - AROUND + i).filter((n) => n >= first && n <= last);
  return (
    <div className={wrong ? 'tape is-wrong' : 'tape'} {...{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel }}>
      <div className="tape__marks" aria-hidden="true">
        {goal && <span style={{ left: `calc(50% + ${(goal[0] / step - place) * MARK - 5}px)`, width: ((goal[1] - goal[0]) / step) * MARK + 10 }} />}
        {marks.map((n) => (
          <i key={n} data-long={n % long === 0} style={{ '--x': `${(n - place) * MARK}px` } as CSSProperties}>
            {n % long === 0 && <b data-near={Math.abs(n - place) * MARK < 78}>{format(n * step)}</b>}
          </i>
        ))}
      </div>
      <label style={{ '--letters': Math.max(1, text.length - (/[.,:]/.test(text) ? 0.6 : 0)) } as CSSProperties}>
        <input
          ref={input} readOnly={chosenOnly} value={text} inputMode={inputMode} autoComplete="off" enterKeyHint="done" maxLength={6} placeholder={placeholder}
          aria-label={label} aria-invalid={wrong || undefined}
          onFocus={(e) => { if (!chosenOnly) e.target.select(); }} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown}
        />
        <span aria-hidden="true">{unit}</span>
      </label>
    </div>
  );
}
