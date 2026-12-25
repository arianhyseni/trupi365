import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import type { Muscle, MuscleLevels, Sex } from '../data/muscles';
import { BodyMap } from './BodyMap';
import { t } from '../i18n';

interface Props {
  sex: Sex;
  levels: MuscleLevels;
  picked: Muscle | null;
  onPick: (muscle: Muscle) => void;
}

type Side = 'front' | 'back';
const otherSide = (side: Side): Side => (side === 'front' ? 'back' : 'front');

/** A finger that moves less than this is a tap. */
const TAP = 10;
/** A slide this long turns the body, also when the finger lets go before it is half way around. */
const SLIDE = 40;
const DEGREES_PER_PIXEL = 0.7;

const HINT_KEY = 'trupi365.body-slide';
/** Whether this member has turned the body with a slide before, on this device. */
function knowsSlide(): boolean {
  try {
    return localStorage.getItem(HINT_KEY) !== null;
  } catch {
    return false;
  }
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One large body that turns around, so every muscle is big enough to tap. */
export function MuscleMap({ sex, levels, picked, onPick }: Props) {
  const [side, setSide] = useState<Side>('front');
  const stage = useRef<HTMLDivElement>(null);
  const slide = useRef<{ x: number; from: Side; moving: boolean } | null>(null);
  /** The browser sends a click after a slide too, and that must not open a muscle. */
  const skipClick = useRef(false);
  const [hint, setHint] = useState(() => !knowsSlide());

  // The body sways once, to show that it can turn.
  useEffect(() => {
    if (!hint || calm()) return;
    const sway = stage.current!.animate(
      [0, 28, 0, -28, 0].map((angle) => ({ transform: `rotateY(${angle}deg)` })),
      { duration: 2000, delay: 700, easing: 'ease-in-out' },
    );
    return () => sway.cancel();
  }, [hint]);
  const learned = () => {
    setHint(false);
    try {
      localStorage.setItem(HINT_KEY, '1');
    } catch {
      // Without storage the hint comes back on the next visit.
    }
  };

  /** Turns the body from this angle until it faces the reader. */
  const settle = (angle: number) => {
    stage.current!.style.transform = '';
    if (calm()) return;
    stage.current!.animate([{ transform: `rotateY(${angle}deg)` }, { transform: 'none' }], { duration: 350, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  };
  const turn = () => {
    setSide(otherSide(side));
    settle(-90);
  };

  const onPointerDown = (e: PointerEvent) => {
    skipClick.current = false;
    if (e.isPrimary && e.button === 0) slide.current = { x: e.clientX, from: side, moving: false };
  };
  const onPointerMove = (e: PointerEvent) => {
    const now = slide.current;
    if (!now || !e.isPrimary) return;
    const distance = e.clientX - now.x;
    if (!now.moving) {
      if (Math.abs(distance) < TAP) return;
      now.moving = true;
      stage.current!.getAnimations().forEach((animation) => animation.cancel());
      // The muscle under the finger goes away when the body turns, so the stage follows the finger instead.
      stage.current!.setPointerCapture(e.pointerId);
    }
    const angle = Math.max(-180, Math.min(180, distance * DEGREES_PER_PIXEL));
    const past = Math.abs(angle) > 90;
    setSide(past ? otherSide(now.from) : now.from);
    stage.current!.style.transform = `rotateY(${past ? angle - Math.sign(angle) * 180 : angle}deg)`;
  };
  const onPointerEnd = (e: PointerEvent) => {
    const now = slide.current;
    if (!now || !e.isPrimary) return;
    slide.current = null;
    if (!now.moving) return;
    skipClick.current = true;
    const distance = e.clientX - now.x;
    const angle = Math.max(-180, Math.min(180, distance * DEGREES_PER_PIXEL));
    if (e.type === 'pointercancel') {
      setSide(now.from);
      settle(0);
    } else if (Math.abs(angle) > 90) {
      learned();
      settle(angle - Math.sign(angle) * 180);
    } else if (Math.abs(distance) >= SLIDE) {
      learned();
      setSide(otherSide(now.from));
      settle(-Math.sign(angle) * 90);
    } else {
      settle(angle);
    }
  };
  const onClickCapture = (e: MouseEvent) => {
    if (skipClick.current) e.stopPropagation();
    skipClick.current = false;
  };

  return (
    <div className="muscle-map">
      <div ref={stage} className="muscle-map__stage" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd} onClickCapture={onClickCapture}>
        <BodyMap sex={sex} side={side} levels={levels} onPick={onPick} picked={picked} />
      </div>
      {hint && (
        <p className="muscle-map__hint">
          <svg viewBox="0 0 48 20" aria-hidden="true"><path d="M4 10h40M10 4l-6 6 6 6M38 4l6 6-6 6" /></svg>
          {t('Rrëshqit për ta kthyer')}
        </p>
      )}
      <button type="button" className="muscle-map__turn" aria-label={side === 'front' ? t('Ktheje trupin nga prapa') : t('Ktheje trupin nga përpara')} onClick={turn}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.5 8.5A9 9 0 0 0 4 7.5M3.5 15.5A9 9 0 0 0 20 16.5" />
          <path d="M4 3v4.5h4.5M20 21v-4.5h-4.5" />
        </svg>
      </button>
      <p className="heat-title">{t('Ngjyra tregon sa seri bën. Prek një muskul.')}</p>
      <div className="heat-key">{t('Pak seri')}<span aria-hidden="true" />{t('Shumë seri')}</div>
    </div>
  );
}
