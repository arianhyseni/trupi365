import type { Figure } from '../data/figures';
import { timeForDepth, type Phase } from '../lib/movement';
import { FigureStage, useMovement } from './FigureStage';
import { Landing } from './Landing';
import { Rhythm } from './Rhythm';
import { t } from '../i18n';

interface Props {
  figure: Figure;
  name: string;
  /** Fuller words for the four parts of the movement. */
  phaseNames?: Record<Phase, string>;
}

/** A large moving figure that can be stopped and moved by hand. */
export function FigurePlayer({ figure, name, phaseNames }: Props) {
  const movement = useMovement(figure);
  const { ready, running, setRunning, phase, depth, setTime } = movement;
  const [there, back] = figure.phases;
  const words = phaseNames ?? { down: there, hold: there, up: back, rest: back };
  return (
    <div className="movement">
      <FigureStage figure={figure} movement={movement} label={t('{name}: figura tregon lëvizjen, me pikat e nyjave', { name })} />
      {/* The rhythm or landing below already names the parts. */}
      {(!ready || !(figure.first || figure.landing) || phaseNames) && <p className="movement__phase">{ready ? words[phase] : t('Po hapet lëvizja…')}</p>}
      <Rhythm figure={figure} phase={ready ? phase : undefined} />
      <Landing figure={figure} phase={ready ? phase : undefined} />
      <div className="movement__controls">
        <button type="button" className="button button--quiet" disabled={!ready} onClick={() => setRunning(!running)}>{running ? t('Ndalo') : t('Luaj')}</button>
        <input
          type="range"
          min="0"
          max="100"
          value={Math.round(depth * 100)}
          disabled={!ready}
          aria-label={t('Lëvize figurën me dorë')}
          onChange={(e) => { setRunning(false); setTime(timeForDepth(figure.tempo, Number(e.target.value) / 100)); }}
        />
      </div>
    </div>
  );
}
