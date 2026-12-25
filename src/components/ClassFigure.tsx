import { useEffect, useState, type CSSProperties } from 'react';
import { AEROBICS_BPM, aerobicsFigures } from '../data/aerobicsFigures';
import { FIGURE_HUE, type Figure } from '../data/figures';
import { sportLooks } from '../data/sportLooks';
import { repSeconds } from '../lib/movement';
import { FigureStage, loadFigure, reducedMotion, type LoadedFigure } from './FigureStage';
import { t } from '../i18n';

const stepFigures: Partial<Record<string, Figure>> = aerobicsFigures;
export const hasStepFigure = (id?: string) => id !== undefined && id in stepFigures;

/** Loads figures before their step comes, so the figure never blinks when the step changes. */
function useLoaded(ids: string[]) {
  const [loaded, setLoaded] = useState<Partial<Record<string, LoadedFigure>>>({});
  const key = ids.join();
  useEffect(() => {
    for (const id of key.split(',')) {
      const figure = stepFigures[id];
      if (figure) loadFigure(figure).then((it) => setLoaded((all) => (all[id] ? all : { ...all, [id]: it })), () => {});
    }
  }, [key]);
  return loaded;
}

interface Props {
  id: string;
  name: string;
  /** Beats since the step started. The figure moves with them. */
  beats: number;
  /** Steps that come soon. */
  soon: string[];
}

/** A step of an aerobics class, moving to the beat and standing still while the class is paused. */
export function ClassFigure({ id, name, beats, soon }: Props) {
  const loaded = useLoaded([id, ...soon.filter(hasStepFigure)])[id];
  const figure = stepFigures[id];
  if (!figure) return null;
  const loop = Math.round((repSeconds(figure.tempo) * AEROBICS_BPM) / 60);
  const { sheet, joints } = loaded && !reducedMotion().matches ? loaded : { sheet: null, joints: null };
  return (
    <div className="exercise-figure exercise-figure--class" style={{ '--turn': `${sportLooks.aerobics.hue - FIGURE_HUE}deg` } as CSSProperties}>
      <FigureStage figure={figure} movement={{ sheet, joints, depth: (beats % loop) / loop }} label={t('{name}: figura tregon lëvizjen', { name })} />
    </div>
  );
}
