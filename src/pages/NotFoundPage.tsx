import { Link } from 'react-router';
import logo from '../assets/objects/logo.webp';
import { Poster } from '../components/Poster';
import { t } from '../i18n';

export function NotFoundPage() {
  return (
    <section>
      <title>{t('Faqja nuk u gjet, Trupi365')}</title>
      <Poster title={t('Kjo faqe nuk u gjet')} image={logo} size={[260, 460]} />
      <div className="week-part">
        <p>{t('Ndoshta adresa ka një gabim, ose faqja nuk është gati ende.')}</p>
        <p><Link className="button button--quiet button--small" to="/">{t('Kthehu te fillimi')}</Link></p>
      </div>
    </section>
  );
}
