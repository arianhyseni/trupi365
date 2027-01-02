import { useEffect, useState } from 'react';
import type { Profile } from '../account/options';
import { figures } from '../data/figures';
import type { Segment } from '../lib/aerobics';
import { formatClock } from '../lib/training';
import { segmentAt, useClassClock } from '../lib/useClassClock';
import { useScreenOn } from '../lib/useScreenOn';
import { useSoundChoice } from '../lib/useSoundChoice';
import { useTopOfPage } from '../lib/useTopOfPage';
import { ClassFigure, hasStepFigure } from './ClassFigure';
import { ExerciseFigure } from './ExerciseFigure';
import { SoundSheet } from './SoundSheet';
import { StopSigns } from './StopSigns';
import { t } from '../i18n';

/** Beats a minute for the figures of the easy steps. */
const STEP_SPEED = 110;

interface Props {
  name: string;
  /** What it is for, before it starts. */
  about: string;
  /** Has to stay the same object while it runs. */
  segments: Segment[];
  sex: Profile['sex'];
  hue: number;
  skipLabel: string;
  /** All of it was led to the end, or the member skipped it. */
  onEnd: (how: 'done' | 'skipped') => void;
}

/** Leads through the warm-up or the stretches of a workout, one move after another. Nothing in it is written down. */
export function GuidePlayer({ name, about, segments, sex, hue, skipLabel, onEnd }: Props) {
  const [sound, changeSound] = useSoundChoice();
  /** While the sounds are open the clock waits, and goes on after if it was running. */
  const [choosing, setChoosing] = useState<{ wasRunning: boolean } | null>(null);
  const { elapsed, running, setRunning, jump, finished, total } = useClassClock(segments, sound);
  useScreenOn(running);
  const started = running || elapsed > 0;
  useTopOfPage(started);
  useEffect(() => { if (finished) onEnd('done'); }, [finished]);

  const { index, start, segment } = segmentAt(segments, elapsed);
  const inside = elapsed - start;
  const next = segments.slice(index + 1).find((s) => s.id !== segment.id);
  const names = segments.map((s) => s.name).filter((one, i, all) => all.indexOf(one) === i);
  const moves = hasStepFigure(segment.id);
  const hasFigure = moves || (segment.id !== undefined && figures[segment.id] !== undefined);
  // The first tap goes to the start of this move, the second to the one before.
  const back = () => jump(inside > 3 || index === 0 ? start : start - segments[index - 1].seconds);

  return (
    <section className="training lesson guided gutter">
      <title>{`${name}, Trupi365`}</title>
      <div className="training__top">
        <div className="lesson__line">
          <span>{name}</span>
          <span>{t('Edhe {time}', { time: formatClock(Math.ceil(total - elapsed)) })}</span>
        </div>
        <div className="lesson__bar" aria-hidden="true"><i style={{ scale: `${elapsed / total} 1` }} /></div>
      </div>
      <div className={hasFigure ? 'training__columns' : 'training__columns lesson--text'}>
        {moves && <ClassFigure id={segment.id!} name={segment.name} beats={(inside * STEP_SPEED) / 60} soon={next?.id ? [next.id] : []} hue={hue} />}
        {hasFigure && !moves && <ExerciseFigure id={segment.figure ?? segment.id!} name={segment.name} sex={sex} hue={hue} otherSide={segment.otherSide} />}
        <div className="training__work">
          {started ? (
            <>
              <div className="lesson__now" aria-live="polite">
                <h1>{segment.name}</h1>
                <p>{segment.how}</p>
              </div>
              <p className="lesson__count" role="timer">{formatClock(Math.ceil(segment.seconds - inside))}</p>
              {segment.note && <p className="guide__note">{segment.note}</p>}
              {next && <p className="muted">{t('Pastaj: {name}', { name: next.name })}</p>}
            </>
          ) : (
            <>
              <div className="lesson__now guide__about">
                <h1>{t('{name}, {minutes} min', { name, minutes: Math.round(total / 60) })}</h1>
                <p>{about}</p>
              </div>
              <ol className="lesson__steps">{names.map((one) => <li key={one}>{one}</li>)}</ol>
            </>
          )}
          <div className="training__buttons lesson__go">
            <button type="button" className="button button--accent button--big" onClick={() => setRunning(!running)}>{running ? t('Pauzë') : started ? t('Vazhdo') : t('Fillo')}</button>
            {/* Within reach before it starts. After that, the way on to the next move is what members need more. */}
            {!started && <button type="button" className="button button--quiet" onClick={() => onEnd('skipped')}>{skipLabel}</button>}
          </div>
          <div className="form__buttons">
            {started && <button type="button" className="button button--quiet" onClick={back}>{t('Prapa')}</button>}
            {started && <button type="button" className="button button--quiet" onClick={() => jump(start + segment.seconds)}>{t('Tjetra')}</button>}
            <button type="button" className="button button--quiet lesson__sound" onClick={() => { setChoosing({ wasRunning: running }); setRunning(false); }}>{t('Zëri')}</button>
            {started && <button type="button" className="button button--quiet" onClick={() => onEnd('skipped')}>{skipLabel}</button>}
          </div>
          <StopSigns />
        </div>
      </div>
      {choosing && <SoundSheet value={sound} canBeOff onChange={changeSound} onClose={() => { setChoosing(null); setRunning(choosing.wasRunning); }} />}
    </section>
  );
}
