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

const COOL = [104, 50, 34];
const HOT = [255, 96, 34];
const SKIN = /head|hands|feet|ankles|knees|neck/;

function heat(level: number) {
  return `rgb(${COOL.map((c, i) => Math.round(c + (HOT[i] - c) * Math.min(1, level))).join(',')})`;
}

function restColor(part: string) {
  if (part === 'hair') return '#262E32';
  return SKIN.test(part) ? '#4A555B' : '#3C464B';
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
          <g key={part} fill={level > 0 ? heat(level) : restColor(part)} stroke={level > 0 ? '#161C1F' : '#5F6C73'} strokeWidth="2.5" strokeLinejoin="round">
            {paths.map((d) => <path key={d} d={d} />)}
          </g>
        );
      })}
    </svg>
  );
}
