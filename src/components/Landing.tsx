import { t } from '../i18n';

/** How to land a jump. */
export function Landing() {
  return (
    <div className="rhythm">
      <ul><li><b>{t('Zbrit butë')}</b><span>{t('Gjunjët në vijë me gishtat e këmbës.')}</span></li></ul>
      <p>{t('Shto ritmin vetëm kur zbret butë çdo herë.')}</p>
    </div>
  );
}
