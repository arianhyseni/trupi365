import { useState } from 'react';
import { inApp } from '../lib/app';
import { toast } from '../lib/toast';
import { t } from '../i18n';

/** Known before the picture is ready, so the buttons don't change place. */
const maySharePictures = () => inApp || (typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }));

/**
 * Shares or saves a picture. It has to be ready before the tap, because a browser only opens its share window right after one.
 * `image` is the object on the alert after saving.
 */
export function SharePicture({ picture, image }: { picture: File | null; image: string }) {
  const [mayShare] = useState(maySharePictures);
  const share = async () => {
    if (import.meta.env.MODE === 'app') return (await import('../lib/phone')).sharePicture(picture!);
    try {
      await navigator.share({ files: [picture!] });
    } catch (error) {
      // Closing the share window also ends up here.
      if (!(error instanceof DOMException && error.name === 'AbortError')) save();
    }
  };
  const save = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(picture!);
    link.download = picture!.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    toast({ look: 'ready', image, title: t('Fotoja u ruajt'), text: t('E gjen te shkarkimet.') });
  };
  return (
    <div className="form__buttons">
      {mayShare && <button type="button" className="button button--accent" disabled={!picture} onClick={share}>{t('Shpërndaje')}</button>}
      {/* The share window of the phone also saves. */}
      {!inApp && <button type="button" className={mayShare ? 'button button--quiet' : 'button button--accent'} disabled={!picture} onClick={save}>{t('Ruaje foton')}</button>}
    </div>
  );
}
