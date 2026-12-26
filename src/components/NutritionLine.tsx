import { Link } from 'react-router';
import { leaf } from '../data/foods';
import { t } from '../i18n';

export const FoodIcon = ({ lines }: { lines: string }) => <svg className="food__icon" viewBox="0 0 24 24" aria-hidden="true"><path d={lines} /></svg>;

/** The way to the food advice on "Java ime". */
export const NutritionLine = () => (
  <div className="page-line">
    <FoodIcon lines={leaf} />
    <p><b>{t('Ushqimi')}</b><small>{t('Çfarë të hash për qëllimin tënd')}</small></p>
    <Link className="button button--quiet" to="/ushqimi">{t('Hape')}</Link>
  </div>
);
