import type { CSSProperties } from 'react';
import { classFigures, figures, FIGURE_HUE, type Figure } from '../data/figures';
import { halfAt } from '../data/liftRhythm';
import { musclesOf } from '../data/logging';
import { levelsOf, muscleNames, type Sex } from '../data/muscles';
import type { Phase } from '../lib/movement';
import { BodyMap } from './BodyMap';
import { staySeconds } from './Landing';
import { breaths } from './Rhythm';
import { FigureStage, useMovement } from './FigureStage';
import { t } from '../i18n';

interface Props {
  id: string;
  name: string;
  sex: Sex;
  /** The page color, so the figure can follow it. */
  hue: number;
  /** In a class, jumps keep the pace of the class. */
  inClass?: boolean;
}

/** Shows how an exercise is done, or which muscles work when it has no moving figure yet. */
export function ExerciseFigure({ id, name, sex, hue, inClass }: Props) {
  const figure = (inClass ? classFigures : figures)[id];
  if (figure) return <MovingFigure key={id} figure={figure} name={name} hue={hue} />;

  const muscles = musclesOf(id);
  if (!muscles) return null;
  const levels = levelsOf(muscles);
  return (
    <div className="exercise-figure body-pair">
      <BodyMap sex={sex} side="front" levels={levels} />
      <BodyMap sex={sex} side="back" levels={levels} />
    </div>
  );
}

/** What the figure is doing now, and a second line when there is more to say. */
function wordsAt({ phases, first, landing, tempo }: Figure, phase: Phase): [string, string?] {
  if (landing?.includes(phase)) return [t('Qëndro'), staySeconds];
  const word = phases[phase === 'down' || phase === 'hold' ? 0 : 1];
  if (tempo.stop && phase === 'up') return [word, t('Zbrit me hap')];
  return [word, first && breaths[halfAt(phase, first)]];
}

function MovingFigure({ figure, name, hue }: { figure: Figure; name: string; hue: number }) {
  const movement = useMovement(figure);
  const { ready, running, setRunning, phase } = movement;
  const [word, more] = wordsAt(figure, phase);
  return (
    <div className="exercise-figure" style={{ '--turn': `${hue - FIGURE_HUE}deg` } as CSSProperties}>
      <FigureStage figure={figure} movement={movement} label={t('{name}: figura tregon lëvizjen', { name })} />
      {ready && (
        <div className="exercise-figure__side">
          <span aria-hidden="true">{word}{more && <small>{more}</small>}</span>
          <button type="button" className="button button--quiet" aria-label={running ? t('Ndalo figurën') : t('Luaj figurën')} onClick={() => setRunning(!running)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={running ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4.5l13 7.5-13 7.5z'} /></svg>
            {t('Figura')}
          </button>
        </div>
      )}
    </div>
  );
}

export const mainMuscles = (id: string) => (musclesOf(id)?.main ?? []).map((m) => muscleNames[m].toLowerCase()).join(', ');
