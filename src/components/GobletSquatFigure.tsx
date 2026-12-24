import { figures } from '../data/figures';
import { timeForDepth, type Phase } from '../lib/movement';
import { FigureStage, useMovement } from './FigureStage';

const figure = figures.gobletSquat!;

const phaseNames: Record<Phase, string> = {
  down: 'Ulja, 3 sekonda',
  hold: 'Ndalo poshtë, 1 sekondë',
  up: 'Ngritja, 1 sekondë',
  rest: 'Lart, merr frymë',
};

export function GobletSquatFigure() {
  const movement = useMovement(figure);
  const { ready, running, setRunning, phase, depth, setTime } = movement;
  return (
    <div className="movement">
      <FigureStage figure={figure} movement={movement} label="Figurë që tregon uljen me peshë në gjoks, me pikat e nyjave dhe këndet e ijeve dhe të gjurit" />
      <p className="movement__phase">{ready ? phaseNames[phase] : 'Po hapet lëvizja…'}</p>
      <div className="movement__controls">
        <button type="button" className="button button--quiet" disabled={!ready} onClick={() => setRunning(!running)}>{running ? 'Ndalo' : 'Luaj'}</button>
        <input
          type="range"
          min="0"
          max="100"
          value={Math.round(depth * 100)}
          disabled={!ready}
          aria-label="Thellësia e uljes"
          onChange={(e) => { setRunning(false); setTime(timeForDepth(figure.tempo, Number(e.target.value) / 100)); }}
        />
      </div>
    </div>
  );
}
