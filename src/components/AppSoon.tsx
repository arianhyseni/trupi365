import phone from '../assets/objects/phone.webp';
import { t } from '../i18n';
import { inApp } from '../lib/app';
import { Icon } from './Icon';

/**
 * Says that the phone app is on its way. It has no link, because the app has no public page in the store yet.
 * Google's own badge may not be changed and is for apps that people can get, so this is a plain one of ours.
 * When the app is public, put Google's badge here with the link to the store page.
 */
export function AppSoon() {
  if (inApp) return null;
  return (
    <section className="app-soon gutter">
      <div className="container app-soon__row">
        <img src={phone} alt="" width="560" height="990" loading="lazy" />
        <div>
          <h2>{t('Trupi365 në telefonin tënd')}</h2>
          <p className="app-soon__badge"><Icon name="phone" /><span>{t('Së shpejti në')} <b>Google Play</b></span></p>
          <p>{t('Deri atëherë, përdore këtu në shfletues.')}</p>
          <small>{t('Google Play është markë tregtare e Google LLC.')}</small>
        </div>
      </div>
    </section>
  );
}
