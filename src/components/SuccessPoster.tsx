import { useEffect, useRef, useState } from 'react';
import medal from '../assets/objects/medal.webp';
import { drawPoster, lineOf, type Poster, type PosterSize } from '../lib/successPoster';
import { pictureOf } from '../lib/yearCard';
import { t } from '../i18n';
import { Choice } from './Choice';
import { FormError } from './FormParts';
import { SharePicture } from './SharePicture';
import { Sheet } from './Sheet';

const sizes = [{ value: 'story', label: t('Story ose Reel') }, { value: 'post', label: t('Postim') }] as const;

/** A success to publish. The picture is made on this device, and only leaves it when the member shares or saves it. */
export function SuccessPoster({ poster, onClose }: { poster: Poster; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<PosterSize>('story');
  const [made, setMade] = useState<{ size: PosterSize; picture: File } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let closed = false;
    // Drawn aside, so two sizes never mix on the canvas that shows.
    const aside = document.createElement('canvas');
    drawPoster(aside, poster, size)
      .then(async () => {
        const picture = await pictureOf(aside, `trupi365-${poster.id.replace(/[^a-z0-9]+/gi, '-')}-${size}.png`);
        if (closed || !canvas.current) return;
        Object.assign(canvas.current, { width: aside.width, height: aside.height });
        canvas.current.getContext('2d')!.drawImage(aside, 0, 0);
        setMade({ size, picture });
        setFailed(false);
      })
      .catch((error: unknown) => {
        console.warn(error);
        if (!closed) setFailed(true);
      });
    return () => { closed = true; };
  }, [poster, size]);

  const ready = made?.size === size;
  return (
    <Sheet title={t('Trego suksesin tënd')} onClose={onClose}>
      <div className="year-card success-poster">
        <canvas ref={canvas} width={1080} height={1920} data-ready={made !== null} role="img" aria-label={`${poster.title} ${lineOf(poster).join('')}`} />
        <div>
          <Choice label={t('Ku do ta publikosh?')} options={sizes} value={size} onChange={setSize} />
          <p role="status">{ready || failed ? t('Në foto nuk ka emër, peshë trupi ose të dhëna për shëndetin.') : t('Po bëhet fotoja…')}</p>
          <FormError message={failed ? t('Fotoja nuk u bë. Provo përsëri.') : null} />
          <SharePicture picture={ready ? made.picture : null} image={medal} />
        </div>
      </div>
    </Sheet>
  );
}
