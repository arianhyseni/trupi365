import { t } from '../i18n';

/** How a fast walk goes: easy first, faster little by little, and slower at the end. */
export const WalkPace = () => (
  <ol className="walk-pace">
    <li>{t('Nis me hap të lehtë')}</li>
    <li>{t('Shpejto pak nga pak')}</li>
    <li>{t('Në fund ngadalëso')}</li>
  </ol>
);

/** A training day with a walk instead of a workout. */
export const WalkDay = ({ minutes }: { minutes: number }) => (
  <>
    <p>{t('Ec shpejt {minutes} minuta.', { minutes })}</p>
    <WalkPace />
  </>
);
