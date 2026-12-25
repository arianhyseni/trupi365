import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ageLooks, clampAge, lookForAge, MAX_AGE, MIN_AGE } from '../data/ageLooks';
import { figures, type Figure } from '../data/figures';
import { FigureStage, useMovement } from './FigureStage';
import { t } from '../i18n';
import { Rich } from './Rich';

/** Width of one year on the scale, in pixels. */
const YEAR = 14;
const ages = Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => MIN_AGE + i);

interface Props {
  /** The age chosen earlier, or null. */
  chosen: number | null;
  /** The button under the number was pressed. The age is null when nobody chose one. */
  onNext: (age: number | null) => void;
}

/** The first screen: slide the number to your age, then choose an activity. */
export function AgeHero({ chosen, onNext }: Props) {
  const [picked, setPicked] = useState(chosen);
  const age = picked ?? 21;
  const look = lookForAge(age);
  const figure = figures[look.exercise] as Figure;
  const movement = useMovement(figure);
  const choose = (next: number) => setPicked(clampAge(next));

  const dragRef = useRef<{ x: number; age: number } | null>(null);
  const drag = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      dragRef.current = { x: e.clientX, age };
      e.currentTarget.setPointerCapture(e.pointerId);
      // The other figures load now, so they are ready when the number reaches them.
      for (const { exercise } of ageLooks) new Image().src = (figures[exercise] as Figure).sheet;
    },
    onPointerMove: (e: PointerEvent) => {
      const from = dragRef.current;
      if (from && Math.abs(e.clientX - from.x) > 4) choose(from.age - (e.clientX - from.x) / YEAR);
    },
    onPointerUp: () => { dragRef.current = null; },
    onPointerCancel: () => { dragRef.current = null; },
  };

  return (
    <section className="age-hero" data-age={look.id}>
      <div className="age-hero__stage" {...drag}>
        <p className="age-hero__ask"><Rich text="<b>Sa vjeç je?</b> Rrëshqit te mosha jote" /></p>
        <div className="age-hero__number" aria-hidden="true">{age}</div>
        <FigureStage figure={figure} movement={movement} label={t('Figurë që tregon ushtrimin: {exerciseName}', { exerciseName: look.exerciseName })} />
      </div>
      <div className="age-hero__scale" style={{ '--at': `${(MIN_AGE - age) * YEAR}px` } as CSSProperties} {...drag}>
        <div aria-hidden="true">{ages.map((n) => <i key={n}>{n % 5 === 0 && <b>{n}</b>}</i>)}</div>
        <input type="range" min={MIN_AGE} max={MAX_AGE} value={age} aria-label={t('Sa vjeç je?')} aria-valuetext={t('{age} vjeç', { age })} onChange={(e) => choose(Number(e.target.value))} />
      </div>
      {/* All the texts lie on top of each other, so the longest one sets the height and nothing moves between ages. */}
      <div className="age-hero__texts">
        {ageLooks.map(({ id, title, text }) => (
          <div key={id} className="age-hero__text" data-age={id} data-shown={id === look.id}>
            <h1>{title}</h1>
            <p>{text}</p>
          </div>
        ))}
      </div>
      <div className="age-hero__go">
        <button type="button" className="button button--big button--glass" aria-haspopup="dialog" onClick={() => onNext(picked)}>{t('Zgjidh aktivitetin')}</button>
      </div>
    </section>
  );
}
