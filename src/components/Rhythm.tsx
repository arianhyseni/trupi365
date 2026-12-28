import type { Figure } from '../data/figures';
import { halfAt, liftRhythm, type Half } from '../data/liftRhythm';
import type { Phase } from '../lib/movement';
import { t } from '../i18n';

export const breaths: Record<Half, string> = { lift: t('Nxirr frymën'), lower: t('Merr frymë') };

/** How fast to lift and lower a weight, and when to breathe. With a phase, the half that the figure is doing lights up. */
export function Rhythm({ figure: { first, phases }, phase }: { figure: Figure; phase?: Phase }) {
  if (!first) return null;
  const halves: Half[] = first === 'lift' ? ['lift', 'lower'] : ['lower', 'lift'];
  const now = phase && halfAt(phase, first);
  return (
    <div className="rhythm">
      <ol>
        {halves.map((half, i) => {
          const [least, most] = liftRhythm[half];
          return (
            <li key={half} data-half={half} data-on={now === half}>
              <span>{phases[i]}</span>
              <b>{t('{least}–{most} sekonda', { least, most })}</b>
              <span className="rhythm__breath">
                {/* The air goes out, or comes in. */}
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={half === 'lift' ? 'M4 12h15M13 6l6 6-6 6' : 'M20 12H5M11 6l-6 6 6 6'} /></svg>
                {breaths[half]}
              </span>
            </li>
          );
        })}
      </ol>
      <p>{t('Pa vrull, dhe mos e mbaj frymën.')}</p>
    </div>
  );
}
