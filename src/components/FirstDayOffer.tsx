import { Link } from 'react-router';
import bag from '../assets/objects/gym-bag.webp';
import type { Profile } from '../account/options';
import { t } from '../i18n';
import { isFirstGymDay } from '../lib/firstDay';
import type { SavedWorkout } from '../lib/training';

/** Shows beginners what to expect at the gym, until their first saved workout. */
export function FirstDayOffer({ profile, workouts }: { profile: Profile; workouts: SavedWorkout[] }) {
  if (!isFirstGymDay(profile, workouts)) return null;
  return (
    <div className="pic test-offer first-day-offer" data-colors="firstDay">
      <img src={bag} alt="" loading="lazy" />
      <h2>{t('Dita e parë në palestër')}</h2>
      <p>{t('Çfarë të veshësh, çfarë të marrësh dhe ku ta nisësh.')}</p>
      <div className="form__buttons">
        <Link className="button button--white button--small" to="/dita-e-pare">{t('Shiko si shkon')}</Link>
      </div>
    </div>
  );
}
