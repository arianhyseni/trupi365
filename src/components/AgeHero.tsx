import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ageTexts, clampAge, lookForAge, MAX_AGE, MIN_AGE, textForAge } from '../data/ageLooks';
import { t } from '../i18n';
import { Rich } from './Rich';

/** Width of one year on the scale, in pixels. */
const YEAR = 14;
// One picture per age, drawn in Blender. All have the same frame, so the number keeps its place.
const pictures = import.meta.glob<string>('../assets/numbers/*.webp', { eager: true, query: '?url', import: 'default' });
const ages = Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => MIN_AGE + i);

interface Props {
  /** The age chosen earlier, or null. */
  chosen: number | null;
  /** The button under the number was pressed. The age is null when nobody chose one. */
  onNext: (age: number | null) => void;
}

const pictureOf = (age: number) => pictures[`../assets/numbers/${age}.webp`];

/** Loads the pictures of the numbers. Until one is ready, the plain number takes its place. */
function useNumbers(start: number) {
  // The picture of the first age is in the page itself, so it loads before the app runs.
  const [first, setFirst] = useState<number | null>(start);
  const [ready, setReady] = useState<ReadonlySet<number>>(new Set());
  // Keeping the pictures here keeps them in memory, so they appear at once.
  const images = useRef(new Map<number, HTMLImageElement>());
  const load = useCallback((age: number) => {
    if (images.current.has(age)) return;
    const image = new Image();
    images.current.set(age, image);
    image.onload = () => setReady((now) => new Set(now).add(age));
    // A lost connection: the next visit to this age tries again.
    image.onerror = () => { images.current.delete(age); setFirst(null); };
    image.src = pictureOf(age);
  }, []);
  /** All of them, the nearest ages first. */
  const loadAll = (from: number) => [...ages].sort((a, b) => Math.abs(a - from) - Math.abs(b - from)).forEach(load);
  return { ready, first, load, loadAll };
}

/** The first screen: slide the number to your age, then choose an activity. */
export function AgeHero({ chosen, onNext }: Props) {
  const [picked, setPicked] = useState(chosen);
  const age = picked ?? 21;
  const shown = textForAge(age);
  const { ready, first, load, loadAll } = useNumbers(age);
  useEffect(() => load(age), [age, load]);
  const choose = (next: number) => setPicked(clampAge(next));

  const dragRef = useRef<{ x: number; age: number } | null>(null);
  const drag = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      dragRef.current = { x: e.clientX, age };
      e.currentTarget.setPointerCapture(e.pointerId);
      loadAll(age);
    },
    onPointerMove: (e: PointerEvent) => {
      const from = dragRef.current;
      if (from && Math.abs(e.clientX - from.x) > 4) choose(from.age - (e.clientX - from.x) / YEAR);
    },
    onPointerUp: () => { dragRef.current = null; },
    onPointerCancel: () => { dragRef.current = null; },
  };

  return (
    <section className="age-hero" data-look={lookForAge(age)}>
      <div className="age-hero__what">
        <h1>{t('Programi yt i stërvitjes, në shqip dhe falas')}</h1>
        <p>{t('Për shtëpi ose palestër. Ndiq çdo lëvizje, hap pas hapi.')}</p>
      </div>
      <div className="age-hero__stage" {...drag}>
        <p className="age-hero__ask"><Rich text="<b>Sa vjeç je?</b> Rrëshqit te mosha jote" /></p>
        {age === first || ready.has(age)
          ? <img className="age-hero__solid" src={pictureOf(age)} alt="" width="900" height="594" decoding="sync" fetchPriority="high" draggable={false} />
          : <div className={ready.size ? 'age-hero__number' : 'age-hero__number age-hero__number--first'} aria-hidden="true">{age}</div>}
      </div>
      <div className="age-hero__scale" style={{ '--at': `${(MIN_AGE - age) * YEAR}px` } as CSSProperties} {...drag}>
        <div aria-hidden="true">{ages.map((n) => <i key={n}>{n % 5 === 0 && <b>{n}</b>}</i>)}</div>
        <input type="range" min={MIN_AGE} max={MAX_AGE} value={age} aria-label={t('Sa vjeç je?')} aria-valuetext={t('{age} vjeç', { age })} onChange={(e) => choose(Number(e.target.value))} />
      </div>
      {/* All the texts lie on top of each other, so the longest one sets the height and nothing moves between ages. */}
      <div className="age-hero__texts">
        {ageTexts.map((item) => (
          <div key={item.from} className="age-hero__text" data-shown={item === shown}>
            <h2>{item.title}</h2>
            <p>{item.text}</p>
          </div>
        ))}
      </div>
      <div className="age-hero__go">
        <button type="button" className="button button--big button--glass" aria-haspopup="dialog" onClick={() => onNext(picked)}>{t('Zgjidh aktivitetin')}</button>
      </div>
    </section>
  );
}
