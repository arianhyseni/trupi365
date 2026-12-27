import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useAuth } from '../account/AuthProvider';
import { tours } from '../data/tours';
import { isTourDue, placeBalloon, tourSeen, type Box, type Place, type TourName } from '../lib/help';
import { t } from '../i18n';

/** The page gets a moment to settle before the first balloon. */
const WAIT = 900;
/** How long a balloon takes to go, in milliseconds. The same as in the styles. */
const GO = 150;
/** Room between the target and the edge of the light. */
const AROUND = 8;
/** The balloon comes up when the light is this close to its target. */
const NEAR = 24;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const isShown = (at: string) => (document.querySelector(at)?.getClientRects().length ?? 0) > 0;

/** Opens a tour by itself for a new member. `ready` is false while the page still loads or something else is going on. */
export function useTour(name: TourName, { isNew, ready }: { isNew: boolean; ready: boolean }) {
  const userId = useAuth().user?.id;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!userId || !ready || open || !isTourDue(userId, name, isNew)) return;
    const timer = setTimeout(() => { if (!document.querySelector('dialog[open]')) setOpen(true); }, WAIT);
    return () => clearTimeout(timer);
  }, [userId, name, isNew, ready, open]);
  const close = useCallback(() => {
    if (userId) tourSeen(userId, name);
    setOpen(false);
  }, [userId, name]);
  return { open, start: () => setOpen(true), close };
}

/** Where the target is on the page, with some room around it. */
function boxOf(element: Element): Box {
  const box = element.getBoundingClientRect();
  const x = Math.max(4, box.left - AROUND);
  return { x, y: box.top + scrollY - AROUND, width: Math.min(innerWidth - 4, box.right + AROUND) - x, height: box.height + 2 * AROUND };
}

const sides = ['x', 'y', 'width', 'height'] as const;

/** Balloons that lead a new member over the page. A light moves from one thing to the next, and a finger shows what to do there. */
export function Tour({ name, onClose }: { name: TourName; onClose: () => void }) {
  const [steps] = useState(() => tours[name].filter((step) => isShown(step.at)));
  const [index, setIndex] = useState(0);
  const [place, setPlace] = useState<Pick<Place, 'side' | 'tail'>>({ side: 'below', tail: 0 });
  const dialog = useRef<HTMLDialogElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const balloon = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  /** Where the light is on the page, and how fast it moves. */
  const now = useRef<{ box: Box; speed: Box } | null>(null);
  const going = useRef<ReturnType<typeof setTimeout>>(undefined);
  const titleId = useId();
  const textId = useId();
  const step = steps[index];
  const last = index === steps.length - 1;

  useLayoutEffect(() => {
    const element = dialog.current!;
    if (!steps.length) return onClose();
    if (!element.open) element.showModal();
    const before = scrollY;
    // The page only moves with the tour.
    const stay = (event: Event) => event.preventDefault();
    element.addEventListener('wheel', stay, { passive: false });
    element.addEventListener('touchmove', stay, { passive: false });
    return () => {
      element.removeEventListener('wheel', stay);
      element.removeEventListener('touchmove', stay);
      clearTimeout(going.current);
      window.scrollTo({ top: before, behavior: calm() ? 'instant' : 'smooth' });
    };
  }, []);

  useEffect(() => {
    const target = step && document.querySelector(step.at);
    if (!target) return;
    const still = calm();
    const stays = target.closest('.site-header, .dock') !== null;
    let frame = 0;
    let before = performance.now();
    let measured = '';
    let spot: Place | null = null;
    let here = false;

    const draw = (time: number) => {
      const goal = boxOf(target);
      const bubble = { width: balloon.current!.offsetWidth, height: balloon.current!.offsetHeight };
      // Something above it may still load, and a phone may be turned.
      const measure = [...sides.map((side) => Math.round(goal[side])), bubble.height, innerWidth, innerHeight].join();
      if (measure !== measured) {
        measured = measure;
        const screen = { width: document.documentElement.clientWidth, height: innerHeight };
        if (stays) {
          // The menu moves along with the screen, so there is nothing to scroll to.
          const top = scrollY;
          const onScreen = placeBalloon({ ...goal, y: goal.y - top }, bubble, screen, innerHeight);
          spot = { ...onScreen, y: onScreen.y + top, scroll: top };
        } else {
          spot = placeBalloon(goal, bubble, screen, document.documentElement.scrollHeight);
          window.scrollTo({ top: spot.scroll, behavior: still ? 'instant' : 'smooth' });
        }
        setPlace({ side: spot.side, tail: spot.tail });
      }

      // The first light closes in from the whole screen.
      now.current ??= { box: { x: -40, y: scrollY - 40, width: innerWidth + 80, height: innerHeight + 80 }, speed: { x: 0, y: 0, width: 0, height: 0 } };
      const { box, speed } = now.current;
      let away = 0;
      // Small steps, so a slow phone gets the same movement.
      let seconds = Math.min(0.064, (time - before) / 1000);
      before = time;
      if (still) Object.assign(box, goal);
      for (; seconds > 0; seconds -= 0.008) {
        const part = Math.min(0.008, seconds);
        for (const side of sides) {
          speed[side] += ((goal[side] - box[side]) * 150 - speed[side] * 22) * part;
          box[side] += speed[side] * part;
        }
      }
      for (const side of sides) away = Math.max(away, Math.abs(goal[side] - box[side]));

      const corner = getComputedStyle(target).borderTopLeftRadius;
      const radius = corner.endsWith('%') ? goal.width / 2 : parseFloat(corner) || 18;
      Object.assign(light.current!.style, {
        transform: `translate(${box.x}px, ${box.y - scrollY}px)`, width: `${Math.max(0, box.width)}px`, height: `${Math.max(0, box.height)}px`, borderRadius: `${radius + AROUND}px`,
      });
      balloon.current!.style.transform = `translate(${spot!.x}px, ${spot!.y - scrollY}px)`;
      if (!here && away < NEAR) {
        here = true;
        dialog.current!.dataset.here = 'true';
        button.current?.focus({ preventScroll: true });
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [step]);

  const leave = (then: () => void) => {
    // The balloon is still on its way in or out.
    if (dialog.current!.dataset.here !== 'true') return;
    dialog.current!.dataset.here = 'false';
    going.current = setTimeout(then, calm() ? 0 : GO);
  };
  const next = () => leave(() => (last ? dialog.current!.close() : setIndex(index + 1)));
  const onKeyDown = (event: KeyboardEvent) => {
    // Only someone with a keyboard needs to see which button is chosen.
    dialog.current!.dataset.keys = 'true';
    if (event.key === 'ArrowRight') next();
    if (event.key === 'ArrowLeft' && index > 0) leave(() => setIndex(index - 1));
  };

  if (!step) return null;
  return (
    <dialog ref={dialog} className="tour" aria-labelledby={titleId} aria-describedby={textId} onClose={onClose} onKeyDown={onKeyDown} onClick={next}>
      <div ref={light} className="tour__light">{step.finger && <i key={index} data-finger={step.finger} />}</div>
      <div ref={balloon} className="tour__place">
        <div className="tour__balloon" data-side={place.side} style={{ '--tail': `${place.tail}px` } as CSSProperties} onClick={(event) => event.stopPropagation()}>
          <h2 id={titleId}>{step.title}</h2>
          <p id={textId}>{step.text}</p>
          <div className="tour__foot">
            <span role="img" aria-label={t('{n} nga {all}', { n: index + 1, all: steps.length })}>{steps.map((s, i) => <i key={s.at} data-on={i === index} />)}</span>
            {!last && <button type="button" onClick={() => leave(() => dialog.current!.close())}>{t('Kapërce')}</button>}
            <button ref={button} type="button" className="button button--accent" onClick={next}>{last ? t('E kuptova') : t('Tjetra')}</button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
