import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import bar from '../assets/bar/bar.webp';
import plate from '../assets/bar/plate.webp';
import small from '../assets/bar/small.webp';
import { shortWeekdays, weekdays } from '../data/plans';

interface Props {
  label: string;
  /** The weekdays with a big plate. 0 is Monday. */
  loaded: readonly number[];
  pressed: (day: number) => boolean;
  /** What screen readers say for a day. */
  nameOf?: (day: number) => string;
  /** Days with a check mark. */
  done?: ReadonlySet<number>;
  onPress: (day: number) => void;
  /** Sliding a finger along the bar presses each day on its way. */
  slide?: boolean;
  /** Only the pressed day has color. */
  single?: boolean;
}

/** The week as a loaded bar, with one plate for each day. */
export function Bar({ label, loaded, pressed, nameOf, done, onPress, slide, single }: Props) {
  // The plates go on one by one when the bar comes into view.
  const [seen, setSeen] = useState(false);
  const [touched, setTouched] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const from = useRef<{ x: number; moved: boolean } | null>(null);
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setSeen(true);
      watch.disconnect();
    }, { threshold: 0.5 });
    watch.observe(stage.current!);
    return () => watch.disconnect();
  }, []);

  const press = (day: number) => {
    setTouched(true);
    onPress(day);
  };
  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const start = from.current;
    if (!start || (!start.moved && Math.abs(e.clientX - start.x) < 10)) return;
    start.moved = true;
    const day = [...e.currentTarget.querySelectorAll('button')].findIndex((button) => {
      const { left, right } = button.getBoundingClientRect();
      return e.clientX >= left && e.clientX < right;
    });
    if (day >= 0 && !pressed(day)) press(day);
  };

  return (
    <div className="bar" data-seen={seen} data-single={single}>
      <div
        className="bar__stage" role="group" aria-label={label} ref={stage}
        onPointerDown={slide ? (e) => { from.current = { x: e.clientX, moved: false }; } : undefined}
        onPointerMove={slide ? follow : undefined}
        // A slide ends with a click on the day where it began, and that must not count.
        onClickCapture={(e) => { if (from.current?.moved) e.stopPropagation(); from.current = null; }}
        onPointerCancel={() => { from.current = null; }}
        onPointerLeave={() => { if (!from.current?.moved) from.current = null; }}
      >
        <img className="bar__bar" src={bar} alt="" width="864" height="240" draggable={false} />
        {weekdays.map((name, i) => (
          <button key={name} type="button" aria-label={nameOf?.(i) ?? name} aria-pressed={pressed(i)} data-loaded={loaded.includes(i)} style={{ '--i': i, '--wait': touched ? '0s' : `${i * 0.11}s` } as CSSProperties} onClick={() => press(i)}>
            <img src={small} alt="" width="304" height="384" draggable={false} />
            <img src={plate} alt="" width="304" height="384" draggable={false} />
            <span>{shortWeekdays[i]}{done?.has(i) && <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5 5 9.5 10 3" /></svg>}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
