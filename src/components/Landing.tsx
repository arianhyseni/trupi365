import type { Figure } from '../data/figures';
import { landingSeconds } from '../data/landing';
import type { Phase } from '../lib/movement';
import { t } from '../i18n';

export const staySeconds = t('{seconds} sekonda', { seconds: landingSeconds.join('–') });

/** How to land a jump: softly, then stay before the next one. With a phase, the part that the figure is doing lights up. */
export function Landing({ figure: { landing, tempo }, phase }: { figure: Figure; phase?: Phase }) {
  if (!landing) return null;
  const stays = phase && landing.includes(phase);
  // From a box, the figure stands up and comes down after the landing.
  const jumps = phase && !stays && !(tempo.stop && phase !== 'down');
  return (
    <div className="rhythm">
      <ol>
        <li data-on={jumps}><span>{t('Kërce')}</span><b>{t('Zbrit butë')}</b></li>
        <li data-on={stays}>
          <span>{t('Qëndro')}</span>
          <b>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5l3 2M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM9 2h6" /></svg>
            {staySeconds}
          </b>
        </li>
      </ol>
      <p>{t('Gjunjët në vijë me gishtat e këmbës. Shto ritmin vetëm kur zbret butë çdo herë.')}</p>
    </div>
  );
}
