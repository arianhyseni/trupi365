import { useCallback, useEffect, useEffectEvent, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { muscleNames, type Muscle, type MuscleLevels, type Sex } from '../data/muscles';
import type { Body3d } from '../lib/body3d';
import { useTheme } from '../lib/theme';
import { BodyMap } from './BodyMap';
import { t } from '../i18n';

interface Props {
  sex: Sex;
  levels: MuscleLevels;
  picked: Muscle | null;
  onPick: (muscle: Muscle) => void;
  /** Beside the head, on the left. */
  note?: ReactNode;
  /** A calm light behind the body. */
  lit?: boolean;
}

/** A finger that moves less than this is a tap. */
const TAP = 10;
/** After a slide this long the member knows that the body turns. */
const SLIDE = 40;
const DEGREES_PER_PIXEL = 0.6;
/** The flat body only shows when the 3D one takes longer than this. */
const PATIENCE = 1500;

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
const seesBack = (angle: number) => Math.cos((angle * Math.PI) / 180) < 0;

/** From where each muscle is seen best. The others are seen from the front. */
const BEST_ANGLE: Partial<Record<Muscle, number>> = {
  gluteal: 180, hamstring: 180, calves: 180, 'upper-back': 180, 'lower-back': 180, trapezius: 180, triceps: 210, obliques: -50, forearm: -30, deltoids: -40,
};

/** One large 3D body that turns all the way round. Every muscle can be tapped. */
export function MuscleMap({ sex, levels, picked, onPick, note, lit }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const body = useRef<Body3d | null>(null);
  const angle = useRef(0);
  const frame = useRef(0);
  const slide = useRef<{ x: number; from: number; moving: boolean; speed: number; lastX: number; lastTime: number } | null>(null);
  /** The browser sends a click after a slide too, and that must not open a muscle. */
  const skipClick = useRef(false);
  const [state, setState] = useState<'loading' | 'ready' | 'flat'>('loading');
  const [back, setBack] = useState(false);
  const [focused, setFocused] = useState<Muscle | null>(null);
  const [hint, setHint] = useState(() => !knowsSlide());

  const show = useCallback((next: number) => {
    angle.current = next;
    setBack(seesBack(next));
    body.current?.draw(next);
  }, []);

  /** Moves the body to where `path` says, from 0 to 1, until it is there or a finger stops it. */
  const animate = useCallback((duration: number, path: (progress: number) => number) => {
    cancelAnimationFrame(frame.current);
    if (calm()) return show(path(1));
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      show(path(progress));
      if (progress < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [show]);
  const turnTo = useCallback((target: number) => {
    const from = angle.current;
    animate(600, (p) => from + (target - from) * (1 - (1 - p) ** 3));
  }, [animate]);

  const repaint = useEffectEvent(() => {
    body.current?.paint(levels, picked ?? focused);
    body.current?.draw(angle.current);
  });
  const sway = useEffectEvent(() => {
    if (hint && !calm()) animate(2600, (p) => Math.sin(p * Math.PI * 2) * 32);
  });

  useEffect(() => {
    // A canvas cannot be drawn on again after it was closed, so every body gets its own.
    const canvas = document.createElement('canvas');
    canvas.className = 'muscle-map__body';
    canvas.setAttribute('aria-hidden', 'true');
    let closed = false;
    const flat = () => !closed && setState('flat');
    const slow = setTimeout(flat, PATIENCE);
    const resized = new ResizeObserver(() => body.current?.draw(angle.current));
    canvas.addEventListener('webglcontextlost', () => {
      body.current = null;
      canvas.remove();
      flat();
    });
    stage.current!.append(canvas);
    import('../lib/body3d').then(({ openBody3d }) => openBody3d(canvas, sex)).then((opened) => {
      clearTimeout(slow);
      if (closed) return opened.close();
      body.current = opened;
      setState('ready');
      repaint();
      resized.observe(canvas);
      sway();
    }).catch((error: unknown) => {
      console.warn('The flat body is shown instead.', error);
      canvas.remove();
      flat();
    });
    return () => {
      closed = true;
      clearTimeout(slow);
      cancelAnimationFrame(frame.current);
      resized.disconnect();
      body.current?.close();
      body.current = null;
      canvas.remove();
    };
  }, [sex]);

  const theme = useTheme();
  useEffect(() => repaint(), [levels, picked, focused, theme]);
  // The colour of the sport fades in, and the body takes it over at the end.
  useEffect(() => {
    const faded = (e: TransitionEvent) => {
      if (e.propertyName === '--h') repaint();
    };
    document.addEventListener('transitionend', faded);
    return () => document.removeEventListener('transitionend', faded);
  }, []);

  const learned = () => {
    setHint(false);
    try {
      localStorage.setItem(HINT_KEY, '1');
    } catch {
      // Without storage the hint comes back on the next visit.
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    if (state !== 'ready' || !e.isPrimary || e.button !== 0) return;
    skipClick.current = false;
    cancelAnimationFrame(frame.current);
    slide.current = { x: e.clientX, from: angle.current, moving: false, speed: 0, lastX: e.clientX, lastTime: e.timeStamp };
  };
  const onPointerMove = (e: PointerEvent) => {
    const now = slide.current;
    if (!e.isPrimary) return;
    if (!now) {
      if (state === 'ready' && e.pointerType === 'mouse') stage.current!.style.cursor = muscleUnder(e) ? 'pointer' : 'grab';
      return;
    }
    const distance = e.clientX - now.x;
    if (!now.moving) {
      if (Math.abs(distance) < TAP) return;
      now.moving = true;
      stage.current!.setPointerCapture(e.pointerId);
    }
    const time = Math.max(1, e.timeStamp - now.lastTime);
    now.speed = now.speed * 0.6 + ((e.clientX - now.lastX) / time) * 0.4;
    now.lastX = e.clientX;
    now.lastTime = e.timeStamp;
    show(now.from + distance * DEGREES_PER_PIXEL);
  };
  const onPointerEnd = (e: PointerEvent) => {
    const now = slide.current;
    if (!now || !e.isPrimary) return;
    slide.current = null;
    if (!now.moving) return;
    skipClick.current = true;
    if (Math.abs(e.clientX - now.x) >= SLIDE) learned();
    // A quick slide lets the body turn on a little, unless the finger rested before it let go.
    const speed = e.timeStamp - now.lastTime > 60 ? 0 : Math.max(-3, Math.min(3, now.speed));
    const from = angle.current;
    const further = speed * DEGREES_PER_PIXEL * 260;
    if (Math.abs(further) > 4 && !calm()) animate(780, (p) => from + further * (1 - (1 - p) ** 3));
  };
  // Not when the finger goes up: the click after it would land on the window that just opened.
  const onClick = (e: MouseEvent) => {
    if (state !== 'ready' || skipClick.current) return;
    const muscle = muscleUnder(e);
    if (muscle) onPick(muscle);
  };
  const muscleUnder = (e: MouseEvent) => {
    const box = stage.current!.querySelector('canvas')!.getBoundingClientRect();
    return body.current?.muscleAt(e.clientX - box.left, e.clientY - box.top) ?? null;
  };

  /** Shows a muscle that was chosen with the keyboard. */
  const onFocus = (muscle: Muscle) => {
    setFocused(muscle);
    const target = BEST_ANGLE[muscle] ?? 0;
    turnTo(target + Math.round((angle.current - target) / 360) * 360);
  };

  return (
    <div className="muscle-map" data-lit={lit}>
      {note && <div className="muscle-map__note">{note}</div>}
      <div ref={stage} className="muscle-map__stage" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd} onClick={onClick}>
        {state === 'flat' && <BodyMap sex={sex} side={back ? 'back' : 'front'} levels={levels} onPick={onPick} picked={picked} />}
      </div>
      {state === 'ready' && (
        <div className="visually-hidden" role="group" aria-label={t('Muskujt')}>
          {(Object.keys(muscleNames) as Muscle[]).map((muscle) => (
            <button key={muscle} type="button" aria-haspopup="dialog" onFocus={(e) => e.target.matches(':focus-visible') && onFocus(muscle)} onBlur={() => setFocused(null)} onClick={() => onPick(muscle)}>
              {muscleNames[muscle]}
            </button>
          ))}
        </div>
      )}
      {hint && state === 'ready' && (
        <p className="muscle-map__hint">
          <svg viewBox="0 0 48 20" aria-hidden="true"><path d="M4 10h40M10 4l-6 6 6 6M38 4l6 6-6 6" /></svg>
          {t('Rrëshqit për ta kthyer')}
        </p>
      )}
      <button type="button" className="muscle-map__turn" aria-label={back ? t('Ktheje trupin nga përpara') : t('Ktheje trupin nga prapa')} onClick={() => turnTo((Math.round(angle.current / 180) + 1) * 180)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.5 8.5A9 9 0 0 0 4 7.5M3.5 15.5A9 9 0 0 0 20 16.5" />
          <path d="M4 3v4.5h4.5M20 21v-4.5h-4.5" />
        </svg>
      </button>
      <p className="heat-title">{t('Prek një muskul')}</p>
      <div className="heat-key">{t('Pak seri')}<span aria-hidden="true" />{t('Shumë seri')}</div>
    </div>
  );
}
