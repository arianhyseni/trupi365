import type { Figure } from '../data/figures';
import { timeForDepth, type Phase } from '../lib/movement';
import { FigureStage, useMovement } from './FigureStage';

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
      <FigureStage figure={figure} movement={movement} label={`${name}: figura tregon lëvizjen, me pikat e nyjave`} />
      <p className="movement__phase">{ready ? words[phase] : 'Po hapet lëvizja…'}</p>
      <div className="movement__controls">
        <button type="button" className="button button--quiet" disabled={!ready} onClick={() => setRunning(!running)}>{running ? 'Ndalo' : 'Luaj'}</button>
        <input
          type="range"
          min="0"
          max="100"
          value={Math.round(depth * 100)}
          disabled={!ready}
          aria-label="Lëvize figurën me dorë"
          onChange={(e) => { setRunning(false); setTime(timeForDepth(figure.tempo, Number(e.target.value) / 100)); }}
        />
      </div>
    </div>
  );
}
