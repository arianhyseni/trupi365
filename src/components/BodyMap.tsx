import type { CSSProperties, KeyboardEvent } from 'react';
import shapes from '../data/bodyShapes.json';
import { muscleNames, type Muscle, type MuscleLevels, type Sex } from '../data/muscles';
import { t } from '../i18n';

type View = 'mf' | 'mb' | 'ff' | 'fb';

const bodies = shapes as unknown as Record<View, [part: string, paths: string[]][]>;

const viewBoxes: Record<View, string> = {
  mf: '44 78 641 1281',
  mb: '763 78 641 1282',
  ff: '-47 -21 736 1471',
  fb: '775 -21 736 1471',
};

const isMuscle = (part: string): part is Muscle => part in muscleNames;

const SKIN = /head|hands|feet|ankles|knees|neck/;

function partClass(part: string) {
  if (part === 'hair') return 'body-map__hair';
  return SKIN.test(part) ? 'body-map__skin' : undefined;
}

interface Props {
  sex: Sex;
  side: 'front' | 'back';
  levels: MuscleLevels;
  /** Makes every muscle a button. */
  onPick?: (muscle: Muscle) => void;
  picked?: Muscle | null;
}

export function BodyMap({ sex, side, levels, onPick, picked }: Props) {
  const view: View = `${sex}${side === 'front' ? 'f' : 'b'}`;
  const label = `${sex === 'f' ? t('Trup gruaje') : t('Trup burri')}, ${side === 'front' ? t('pamja përpara') : t('pamja prapa')}`;
  return (
    <svg className={onPick ? 'body-map body-map--buttons' : 'body-map'} viewBox={viewBoxes[view]} role={onPick ? 'group' : 'img'} aria-label={label}>
      {/* A wide invisible edge below the drawing, so a finger also hits the thin muscles. */}
      {onPick && bodies[view].map(([part, paths]) => isMuscle(part) && (
        <g key={part} className="body-map__reach" aria-hidden="true" onClick={() => onPick(part)}>
          {paths.map((d) => <path key={d} d={d} />)}
        </g>
      ))}
      {bodies[view].map(([part, paths]) => {
        const level = levels[part as Muscle] ?? 0;
        const className = [level > 0 ? 'is-working' : partClass(part), part === picked && 'is-picked'].filter(Boolean).join(' ') || undefined;
        return (
          <g key={part} className={className} style={level > 0 ? ({ '--level': `${Math.min(1, level) * 100}%` } as CSSProperties) : undefined} {...(onPick && isMuscle(part) ? buttonProps(part, onPick) : {})}>
            {paths.map((d) => <path key={d} d={d} />)}
          </g>
        );
      })}
    </svg>
  );
}

/** SVG has no button element, so the keyboard and screen readers need these. */
function buttonProps(muscle: Muscle, onPick: (muscle: Muscle) => void) {
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': muscleNames[muscle],
    'aria-haspopup': 'dialog' as const,
    onClick: () => onPick(muscle),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      onPick(muscle);
    },
  };
}
