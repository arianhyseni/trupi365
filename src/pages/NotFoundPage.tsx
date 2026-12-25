import { Link } from 'react-router';
import { t } from '../i18n';

export function NotFoundPage() {
  return (
    <section className="section gutter">
      <title>{t('Faqja nuk u gjet, Trupi365')}</title>
      <div className="container">
        <h1 className="title">{t('Kjo faqe nuk u gjet')}</h1>
        <p className="lead">{t('Ndoshta adresa ka një gabim, ose faqja nuk është gati ende.')}</p>
        <p><Link to="/">{t('Kthehu te fillimi')}</Link></p>
      </div>
    </section>
  );
}
