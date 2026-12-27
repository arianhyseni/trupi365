import { useEffect, useRef, useState, type CSSProperties } from 'react';
import bar from '../assets/bar/bar.webp';
import plate from '../assets/bar/plate.webp';
import small from '../assets/bar/small.webp';
import { shortWeekdays, weekdays } from '../data/plans';

interface Props {
  label: string;
  /** The weekdays with a big plate. 0 is Monday. */
  loaded: readonly number[];
  pressed: (day: number) => boolean;
  onPress: (day: number) => void;
}

/** The week as a loaded bar, with one plate for each day. */
export function Bar({ label, loaded, pressed, onPress }: Props) {
  // The plates go on one by one when the bar comes into view.
  const [seen, setSeen] = useState(false);
  const [touched, setTouched] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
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

  return (
    <div className="bar" data-seen={seen}>
      <div className="bar__stage" role="group" aria-label={label} ref={stage}>
        <img className="bar__bar" src={bar} alt="" width="864" height="240" draggable={false} />
        {weekdays.map((name, i) => (
          <button key={name} type="button" aria-label={name} aria-pressed={pressed(i)} data-loaded={loaded.includes(i)} style={{ '--i': i, '--wait': touched ? '0s' : `${i * 0.11}s` } as CSSProperties} onClick={() => press(i)}>
            <img src={small} alt="" width="304" height="384" draggable={false} />
            <img src={plate} alt="" width="304" height="384" draggable={false} />
            <span>{shortWeekdays[i]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
