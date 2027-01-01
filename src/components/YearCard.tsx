import { useEffect, useRef, useState } from 'react';
import { partsOf } from '../lib/date';
import type { YearDay, YearSummary } from '../lib/year';
import { cardFacts, cardLines, drawYearCard, pictureOf } from '../lib/yearCard';
import { FormError } from './FormParts';
import { SharePicture } from './SharePicture';
import { Sheet } from './Sheet';
import year3d from '../assets/objects/year.webp';
import { t } from '../i18n';

/** The picture of the year, made on this device. It only leaves it when the member shares or saves it. */
export function YearCard({ days, summary, onClose }: { days: YearDay[]; summary: YearSummary; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [picture, setPicture] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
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

  return (
    <Sheet title={t('Viti im')} onClose={onClose}>
      <div className="year-card">
        <canvas ref={canvas} role="img" aria-label={t('Foto me vitin tënd: {workouts}.', { workouts: [...cardFacts(summary).map(({ value, label }) => `${value} ${label}`), ...cardLines(summary)].join(', ') })} />
        <div>
          <p>{t('Në foto janë vetëm stërvitjet, koha, muaji më i fortë, pesha e ngritur dhe ushtrimet më të shpeshta.')}</p>
          <FormError message={failed ? t('Fotoja nuk u bë. Provo përsëri.') : null} />
          <SharePicture picture={picture} image={year3d} />
        </div>
      </div>
    </Sheet>
  );
}
