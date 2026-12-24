import type { CSSProperties } from 'react';
import shapes from '../data/bodyShapes.json';
import type { Muscle, MuscleLevels, Sex } from '../data/muscles';

type View = 'mf' | 'mb' | 'ff' | 'fb';

const bodies = shapes as unknown as Record<View, [part: string, paths: string[]][]>;

const viewBoxes: Record<View, string> = {
  mf: '44 78 641 1281',
  mb: '763 78 641 1282',
  ff: '-47 -21 736 1471',
  fb: '775 -21 736 1471',
};

const SKIN = /head|hands|feet|ankles|knees|neck/;

function partClass(part: string) {
  if (part === 'hair') return 'body-map__hair';
  return SKIN.test(part) ? 'body-map__skin' : undefined;
}

interface Props {
  sex: Sex;
  side: 'front' | 'back';
  levels: MuscleLevels;
}

export function BodyMap({ sex, side, levels }: Props) {
  const view: View = `${sex}${side === 'front' ? 'f' : 'b'}`;
  const label = `${sex === 'f' ? 'Trup gruaje' : 'Trup burri'}, pamja ${side === 'front' ? 'përpara' : 'prapa'}`;
  return (
    <svg className="body-map" viewBox={viewBoxes[view]} role="img" aria-label={label}>
      {bodies[view].map(([part, paths]) => {
        const level = levels[part as Muscle] ?? 0;
        return (
          <g key={part} className={level > 0 ? 'is-working' : partClass(part)} style={level > 0 ? ({ '--level': `${Math.min(1, level) * 100}%` } as CSSProperties) : undefined}>
            {paths.map((d) => <path key={d} d={d} />)}
          </g>
        );
      })}
    </svg>
  );
}
