import { useEffect, useRef, useState } from 'react';
import { inApp } from '../lib/app';
import { partsOf } from '../lib/date';
import type { YearDay, YearSummary } from '../lib/year';
import { cardFacts, cardLines, drawYearCard, pictureOf } from '../lib/yearCard';
import { FormError } from './FormParts';
import { Sheet } from './Sheet';
import year3d from '../assets/objects/year.webp';
import { toast } from '../lib/toast';
import { t } from '../i18n';

/** Known before the picture is ready, so the buttons don't change place. */
const maySharePictures = () => inApp || (typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }));

/** The picture of the year, made on this device. It only leaves it when the member shares or saves it. */
export function YearCard({ days, summary, onClose }: { days: YearDay[]; summary: YearSummary; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // Made beforehand, because a browser only opens its share window right after a tap.
  const [picture, setPicture] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  const [mayShare] = useState(maySharePictures);
  const { year } = partsOf(days[0].date);

  useEffect(() => {
    let closed = false;
    drawYearCard(canvas.current!, t('Viti im {year}', { year }), days, summary)
      .then(() => pictureOf(canvas.current!, `trupi365-${year}.png`))
      .then((file) => { if (!closed) setPicture(file); })
      .catch((error: unknown) => {
        console.warn(error);
        if (!closed) setFailed(true);
      });
    return () => { closed = true; };
  }, [days, summary, year]);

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
    toast({ look: 'ready', image: year3d, title: t('Fotoja u ruajt'), text: t('E gjen te shkarkimet.') });
  };

  return (
    <Sheet title={t('Viti im')} onClose={onClose}>
      <div className="year-card">
        <canvas ref={canvas} role="img" aria-label={t('Foto me vitin tënd: {workouts}.', { workouts: [...cardFacts(summary).map(({ value, label }) => `${value} ${label}`), ...cardLines(summary)].join(', ') })} />
        <div>
          <p>{t('Në foto janë vetëm stërvitjet, koha, muaji më i fortë, pesha e ngritur dhe ushtrimet më të shpeshta.')}</p>
          <FormError message={failed ? t('Fotoja nuk u bë. Provo përsëri.') : null} />
          <div className="form__buttons">
            {mayShare && <button type="button" className="button button--accent" disabled={!picture} onClick={share}>{t('Shpërndaje')}</button>}
            {/* The share window of the phone also saves. */}
            {!inApp && <button type="button" className={mayShare ? 'button button--quiet' : 'button button--accent'} disabled={!picture} onClick={save}>{t('Ruaje foton')}</button>}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
