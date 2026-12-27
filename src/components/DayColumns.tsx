import { useRef, type PointerEvent } from 'react';
import { shortWeekdays, weekdays } from '../data/plans';
import { addDays, partsOf, weekdayOf } from '../lib/date';
import { t } from '../i18n';

interface Props {
  label: string;
  /** yyyy-mm-dd */
  today: string;
  /** The weekdays with a workout. 0 is Monday. */
  days: readonly number[];
  done: ReadonlySet<number>;
  /** The chosen day, or null for the whole week. */
  chosen: number | null;
  /** What happens on a day, for screen readers. */
  nameOf: (day: number) => string;
  onPick: (day: number) => void;
}

/** This week as seven columns: tall for training and low for rest. Press one, or slide a finger over them. */
export function DayColumns({ label, today, days, done, chosen, nameOf, onPick }: Props) {
  const from = useRef<{ x: number; moved: boolean } | null>(null);
  const now = weekdayOf(today);
  const monday = addDays(today, -now);

  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const start = from.current;
    // A tap that shakes a little is still a tap.
    if (!start || (!start.moved && Math.abs(e.clientX - start.x) < 10)) return;
    if (!start.moved) e.currentTarget.setPointerCapture(e.pointerId);
    start.moved = true;
    const box = e.currentTarget.getBoundingClientRect();
    const day = Math.min(6, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * 7)));
    if (day !== chosen) onPick(day);
  };
  const stop = () => { from.current = null; };

  return (
    <div
      className="day-columns" role="group" aria-label={label} data-all={chosen === null}
      onPointerDown={(e) => { from.current = { x: e.clientX, moved: false }; }}
      onPointerMove={follow} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}
    >
      {weekdays.map((name, day) => {
        const training = days.includes(day);
        const state = done.has(day) ? 'done' : training ? 'planned' : 'rest';
        const parts = [name, day === now && t('Sot'), nameOf(day), state === 'done' && t('e kryer')];
        return (
          <button key={name} type="button" aria-label={parts.filter(Boolean).join(', ')} aria-pressed={day === chosen} aria-current={day === now ? 'date' : undefined} data-training={training} onClick={() => onPick(day)}>
            <span><b>{shortWeekdays[day]}</b><small>{partsOf(addDays(monday, day)).day}</small></span>
            <svg viewBox="0 0 32 32" data-state={state} aria-hidden="true">
              {state === 'rest'
                ? <path d="M25 18.6A9.6 9.6 0 0 1 12.8 6.4 9.6 9.6 0 1 0 25 18.6Z" />
                : <><circle cx="16" cy="16" r="13" />{state === 'done' ? <path d="M10 16.5 14.3 21 22.5 11.5" /> : <path className="day-columns__go" d="M13 10.5v11l9-5.5z" />}</>}
            </svg>
          </button>
        );
      })}
    </div>
  );
}
