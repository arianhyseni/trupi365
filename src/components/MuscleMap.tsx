import { useState } from 'react';
import type { Muscle, MuscleLevels, Sex } from '../data/muscles';
import { BodyMap } from './BodyMap';

interface Props {
  sex: Sex;
  levels: MuscleLevels;
  picked: Muscle | null;
  onPick: (muscle: Muscle) => void;
}

/** One large body that turns around, so every muscle is big enough to tap. */
export function MuscleMap({ sex, levels, picked, onPick }: Props) {
  const [side, setSide] = useState<'front' | 'back'>('front');
  /** Nothing turns before the first tap. */
  const [turned, setTurned] = useState(false);
  const turn = () => {
    setSide(side === 'front' ? 'back' : 'front');
    setTurned(true);
  };
  return (
    <div className="muscle-map">
      <div key={side} className={turned ? 'muscle-map__body is-turning' : 'muscle-map__body'}>
        <BodyMap sex={sex} side={side} levels={levels} onPick={onPick} picked={picked} />
      </div>
      <button type="button" className="muscle-map__turn" aria-label={side === 'front' ? 'Ktheje trupin nga prapa' : 'Ktheje trupin nga përpara'} onClick={turn}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.5 8.5A9 9 0 0 0 4 7.5M3.5 15.5A9 9 0 0 0 20 16.5" />
          <path d="M4 3v4.5h4.5M20 21v-4.5h-4.5" />
        </svg>
      </button>
      <p className="heat-title">Ngjyra tregon sa seri bën. Prek një muskul.</p>
      <div className="heat-key">Pak seri<span aria-hidden="true" />Shumë seri</div>
    </div>
  );
}
