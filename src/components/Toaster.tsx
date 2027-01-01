import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { errorMessage } from '../account/messages';
import { inApp } from '../lib/app';
import { clearToasts, dismiss, toast, toastTime, toasts, useToasts, type Toast, type ToastLook } from '../lib/toast';
import { t } from '../i18n';
import { Icon, type IconName } from './Icon';

const lookIcons: Record<ToastLook, IconName> = { saved: 'check', undo: 'bin', error: 'alert', ready: 'check', progress: 'week', ping: 'chat', win: 'check' };

/** Sideways, in pixels, before an alert lets go. */
const SWIPE = 80;
/** Small pieces of gold, each with its own way. */
const pieces = Array.from({ length: 16 }, (_, i) => ({ '--x': `${Math.round(Math.cos(i * 2.4) * (60 + (i % 4) * 34))}px`, '--y': `${Math.round(Math.sin(i * 2.4) * 46 + 74)}px`, '--turn': `${(i % 2 ? 1 : -1) * (200 + i * 37)}deg`, '--wait': `${(i % 5) * 40}ms` }) as CSSProperties);

/** Every alert of the site: the newest in front, the others waiting behind it. */
export function Toaster() {
  const all = useToasts();
  const box = useRef<HTMLElement>(null);
  const userId = useAuth().user?.id;
  useLeftoversGo(userId);
  useConnectionNews();
  const shown = all.length > 0;
  const newest = all[0]?.id;
  const waiting = all.filter((o) => !o.leaving);

  // Above everything, also above an open window. Only what opens last lies on top, so behind a window it opens once more.
  useLayoutEffect(() => {
    const own = box.current;
    if (!own?.showPopover) return;
    const open = own.matches(':popover-open');
    if (open && (!shown || document.querySelector('dialog[open]'))) own.hidePopover();
    if (shown && !own.matches(':popover-open')) own.showPopover();
  }, [shown, newest]);

  const said = all.find((o) => o.id === newest && !o.silent && !o.leaving);
  const words = said && [said.title, said.text, said.action?.label].filter(Boolean).join('. ');
  return (
    <>
      <p className="visually-hidden" role="status">{said?.look !== 'error' && words}</p>
      <p className="visually-hidden" role="alert">{said?.look === 'error' && words}</p>
      <section ref={box} className="toasts" popover="manual" aria-label={t('Njoftime')}>
        {all.map((o) => <Card key={o.id} toast={o} place={o.leaving ? 0 : waiting.indexOf(o)} />)}
      </section>
    </>
  );
}

function Card({ toast: o, place }: { toast: Toast; place: number }) {
  const { id, look, title, text, image, done, action, to, changed, leaving } = o;
  const [held, setHeld] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; id: number } | null>(null);
  const left = useRef(toastTime[look]);
  const front = place === 0;
  const waits = held || busy || hidden || !front || Boolean(leaving);

  useEffect(() => {
    const look = () => setHidden(document.hidden);
    look();
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, []);
  // Nobody loses time to read or to press while they point at it, or while it waits behind another.
  useEffect(() => {
    if (waits) return;
    const from = Date.now();
    const timer = setTimeout(() => dismiss(id), left.current);
    return () => { clearTimeout(timer); left.current -= Date.now() - from; };
  }, [waits, id]);

  const run = async () => {
    setBusy(true);
    try {
      await action!.run();
      dismiss(id);
    } catch (e) {
      toast({ look: 'error', title: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const move = (x: number, moving: boolean) => {
    const own = card.current!;
    own.style.setProperty('--dx', `${x}px`);
    own.style.setProperty('--fade', String(1 - Math.min(0.7, Math.abs(x) / 320)));
    own.dataset.moving = String(moving);
  };
  const down = (e: PointerEvent) => { if (front && !e.button && !(e.target as Element).closest('button')) start.current = { x: e.clientX, id: e.pointerId }; };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current?.id !== e.pointerId) return;
    const x = e.clientX - start.current.x;
    // Only once it moves, or a press on the link would never arrive.
    if (Math.abs(x) > 6 && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
    move(x, true);
  };
  const up = (e: PointerEvent) => {
    if (start.current?.id !== e.pointerId) return;
    const x = e.clientX - start.current.x;
    start.current = null;
    if (e.type === 'pointerup' && Math.abs(x) > SWIPE) {
      move(Math.sign(x) * 480, false);
      dismiss(id);
    } else move(0, false);
  };

  const words: ReactNode = <><b>{title}</b>{text && <small>{text}</small>}</>;
  return (
    <div
      ref={card} className="toast" data-look={look} data-leaving={leaving} data-behind={!front || undefined} data-waits={waits || undefined} inert={!front || leaving}
      style={{ '--place': place, '--time': `${toastTime[look]}ms`, ...(done && { '--done': Math.min(1, done.days / done.of), '--before': Math.min(1, Math.max(0, done.days - 1) / done.of) }) } as CSSProperties}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHeld(true); }} onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}
      onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up}
    >
      {look === 'ready' && image && <img className="toast__object" src={image} alt="" draggable={false} />}
      {look === 'win' && <span className="toast__gold" aria-hidden="true">{pieces.map((style, i) => <i key={i} style={style} />)}</span>}
      <div className="toast__card">
        {done ? <span className="toast__mark" aria-hidden="true">{done.days}/{done.of}</span>
          : image && look !== 'ready' ? <img className="toast__image" src={image} alt="" draggable={false} />
          : <span className="toast__mark"><Icon name={changed ? 'check' : lookIcons[look]} /></span>}
        {to ? <Link className="toast__words" to={to} draggable={false} onClick={() => dismiss(id)}>{words}</Link> : <p className="toast__words">{words}</p>}
        {action && <button type="button" className="toast__do" disabled={busy} onClick={() => void run()}>{action.label}</button>}
        <button type="button" className="toast__close" aria-label={t('Mbyll')} onClick={() => dismiss(id)}><Icon name="close" /></button>
      </div>
    </div>
  );
}

/** What one member deleted must not wait for the next one on the same computer. */
function useLeftoversGo(userId: string | undefined) {
  const before = useRef(userId);
  useEffect(() => {
    if (before.current && before.current !== userId) clearToasts();
    before.current = userId;
  }, [userId]);
}

/** The phone app has its own line for this, see Connection.tsx. */
function useConnectionNews() {
  useEffect(() => {
    if (inApp) return;
    const gone = () => toast({ look: 'error', title: t('Pa internet.'), text: t('Prit pak para se të ruash.') });
    const back = () => {
      toasts().filter((o) => o.title === t('Pa internet.')).forEach((o) => dismiss(o.id));
      toast({ look: 'saved', title: t('Interneti u kthye') });
    };
    window.addEventListener('offline', gone);
    window.addEventListener('online', back);
    return () => { window.removeEventListener('offline', gone); window.removeEventListener('online', back); };
  }, []);
}
