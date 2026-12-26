import { useEffect, useRef, useState, type ComponentProps, type PointerEvent } from 'react';

/** How long to hold, in milliseconds. The ring in the styles fills in the same time. */
const HOLD = 600;

interface Props extends Omit<ComponentProps<'button'>, 'onClick'> {
  /** Without it, a normal press is enough. */
  hold: boolean;
  onPress: () => void;
  /** Someone let go too early. */
  onShort: () => void;
}

/** A button that has to be held for a moment, so nobody presses it by accident. The keyboard and screen readers just press it. */
export function HoldButton({ hold, onPress, onShort, className = '', ...button }: Props) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The finger is still down after the hold. Its click must not press what the button has become. */
  const spent = useRef(false);
  const press = useRef(onPress);
  useEffect(() => { press.current = onPress; });
  useEffect(() => () => clearTimeout(timer.current), []);

  const start = (e: PointerEvent<HTMLButtonElement>) => {
    spent.current = false;
    if (!hold || e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setHolding(true);
    timer.current = setTimeout(() => {
      spent.current = true;
      setHolding(false);
      navigator.vibrate?.(40);
      press.current();
    }, HOLD);
  };
  const stop = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };

  return (
    <button
      type="button" className={`${className}${hold ? ' is-hold' : ''}${holding ? ' is-holding' : ''}`.trim()} {...button}
      onPointerDown={start} onPointerUp={stop} onPointerCancel={stop} onContextMenu={(e) => { if (hold || spent.current) e.preventDefault(); }}
      onClick={(e) => {
        // A press without a pointer has no count.
        if (e.detail && spent.current) return;
        if (e.detail && hold) return onShort();
        onPress();
      }}
    />
  );
}
