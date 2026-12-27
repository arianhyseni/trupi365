import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { t } from '../i18n';
import { valueAt, type TapeScale } from '../lib/tape';

/** Distance between two marks, in pixels. */
const MARK = 13;
/** Marks drawn above and below the middle. */
const AROUND = 26;

interface Props {
  scale: TapeScale;
  /** As typed. It can be empty or half typed. */
  text: string;
  value: number | null;
  onChange: (text: string) => void;
}

/** A standing tape for the height, beside one big number. Only the tape itself takes the finger, so the page still scrolls next to it. */
export function HeightTape({ scale, text, value, onChange }: Props) {
  const place = value ?? scale.start;
  const drag = useRef<{ y: number; place: number; moved: boolean } | null>(null);
  const put = (next: number) => onChange(String(valueAt(scale, next)));

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return;
    drag.current = { y: e.clientY, place, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    const from = drag.current;
    if (!from || (!from.moved && Math.abs(e.clientY - from.y) < 5)) return;
    from.moved = true;
    put(from.place + (e.clientY - from.y) / MARK);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    drag.current = null;
    if (!from || from.moved) return;
    const box = e.currentTarget.getBoundingClientRect();
    put(place - (e.clientY - box.top - box.height / 2) / MARK);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const way = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (!way) return;
    e.preventDefault();
    put(value === null ? place : place + way);
  };

  const marks = Array.from({ length: AROUND * 2 + 1 }, (_, i) => place - AROUND + i).filter((n) => n >= scale.min && n <= scale.max);
  return (
    <div className="height">
      <div className="height__say">
        <label>
          {t('Gjatësia (cm)')}
          <input value={text} inputMode="decimal" autoComplete="off" maxLength={6} placeholder="–" aria-describedby="body-hint" onFocus={(e) => e.target.select()} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown} />
        </label>
        <Nudge onPress={(way) => put(value === null ? place : place + way)} />
      </div>
      <div className="height__tape" aria-hidden="true" {...{ onPointerDown, onPointerMove, onPointerUp }} onPointerCancel={() => { drag.current = null; }}>
        {marks.map((n) => <i key={n} data-long={n % 10 === 0 ? 'ten' : n % 5 === 0} style={{ '--y': `${(place - n) * MARK}px` } as CSSProperties}>{n % 10 === 0 && <b>{n}</b>}</i>)}
      </div>
    </div>
  );
}

/** One step less or more, for hands that find sliding hard. */
export const Nudge = ({ onPress }: { onPress: (way: 1 | -1) => void }) => (
  <div className="nudge">
    <button type="button" aria-label={t('Më pak')} onClick={() => onPress(-1)}>−</button>
    <button type="button" aria-label={t('Më shumë')} onClick={() => onPress(1)}>+</button>
  </div>
);
