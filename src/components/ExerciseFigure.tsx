import type { CSSProperties } from 'react';
import { figures, FIGURE_HUE, type Figure } from '../data/figures';
import { musclesOf } from '../data/logging';
import { muscleNames, type MuscleLevels, type Sex } from '../data/muscles';
import { BodyMap } from './BodyMap';
import { FigureStage, useMovement } from './FigureStage';

interface Props {
  id: string;
  name: string;
  sex: Sex;
  /** The page color, so the figure can follow it. */
  hue: number;
}

/** Shows how an exercise is done, or which muscles work when it has no moving figure yet. */
export function ExerciseFigure({ id, name, sex, hue }: Props) {
  const figure = figures[id];
  if (figure) return <MovingFigure key={id} figure={figure} name={name} hue={hue} />;

  const muscles = musclesOf(id);
  if (!muscles) return null;
  const levels: MuscleLevels = {};
  for (const m of muscles.helping) levels[m] = 0.35;
  for (const m of muscles.main) levels[m] = 1;
  return (
    <div className="exercise-figure body-pair">
      <BodyMap sex={sex} side="front" levels={levels} />
      <BodyMap sex={sex} side="back" levels={levels} />
    </div>
  );
}

function MovingFigure({ figure, name, hue }: { figure: Figure; name: string; hue: number }) {
  const movement = useMovement(figure);
  const { ready, running, setRunning, phase } = movement;
  return (
    <div className="exercise-figure" style={{ '--turn': `${hue - FIGURE_HUE}deg` } as CSSProperties}>
      <FigureStage figure={figure} movement={movement} label={`${name}: figura tregon lëvizjen`} />
      {ready && (
        <div className="exercise-figure__side">
          <span aria-hidden="true">{figure.phases[phase === 'down' || phase === 'hold' ? 0 : 1]}</span>
          <button type="button" className="button button--quiet" aria-label={running ? 'Ndalo figurën' : 'Luaj figurën'} onClick={() => setRunning(!running)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={running ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4.5l13 7.5-13 7.5z'} /></svg>
            {running ? 'Ndalo' : 'Luaj'}
          </button>
        </div>
      )}
    </div>
  );
}

export const mainMuscles = (id: string) => (musclesOf(id)?.main ?? []).map((m) => muscleNames[m].toLowerCase()).join(', ');
