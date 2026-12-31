import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { keepOpenClass, planOf, readOpenClass } from '../account/openClass';
import type { Profile } from '../account/options';
import { useSubmit } from '../account/useSubmit';
import { saveWorkout, useWorkouts } from '../account/workouts';
import { STEP_BEATS } from '../data/aerobicsProgram';
import { figures } from '../data/figures';
import type { Segment } from '../lib/aerobics';
import { todayIso } from '../lib/date';
import { formatClock, type ExercisePlan, type Feeling, type LoggedExercise } from '../lib/training';
import { segmentAt, useClassClock } from '../lib/useClassClock';
import { useSoundChoice } from '../lib/useSoundChoice';
import { useTopOfPage } from '../lib/useTopOfPage';
import { useScreenOn } from '../lib/useScreenOn';
import { ClassFigure, hasStepFigure } from './ClassFigure';
import { ConfirmBox } from './ConfirmBox';
import { ExerciseFigure } from './ExerciseFigure';
import { Feelings } from './Feelings';
import { FormError, FormPage } from './FormParts';
import { SoundSheet } from './SoundSheet';
import { StopSigns } from './StopSigns';
import { Tour, useTour } from './Tour';
import { t } from '../i18n';

/** Beats a minute for the figure of a step without a beat of its own. */
const STEP_SPEED = 140;

/** Less than this is not worth writing down. */
const LEAST_SECONDS = 60;
/** An exercise that was skipped sooner than this did not work a muscle. */
const LEAST_MOVE_SECONDS = 5;

type Part = Segment['part'];

/** Seconds really done in each part. */
type Done = Partial<Record<Part, number>>;

/** A walk or a run outside, which has its own words and no question about how it felt. */
export interface Outside {
  words: { short: string; stop: string; goOn: string; sure: string };
  /** Under the clock, before the start. */
  hint: string;
  save: string;
  /** The last screen, by what was really done. */
  end: (done: Done) => { title: string; text: string };
  /** Written down with the time. */
  extra?: (done: Done) => Pick<LoggedExercise, 'step'>;
  /** The way through it, with the piece of now. */
  strip?: (index: number) => ReactNode;
}

interface Props {
  name: string;
  /** Has to stay the same object while the class runs. */
  segments: Segment[];
  /** The steps of each combination, or the moves of each round. */
  groups: { id: string; name: string }[][];
  partNames: Partial<Record<Part, string>>;
  /** What is written down, and which parts of the class count for it. */
  log: { plan: ExercisePlan; parts: Part[] }[];
  sex: Profile['sex'];
  hue: number;
  outside?: Outside;
}

const classWords: Outside['words'] = { short: t('Ora ishte shumë e shkurtër për ta ruajtur.'), stop: t('Mbaro orën'), goOn: t('Vazhdo orën'), sure: t('Ta mbarojmë orën këtu?') };

/** Leads the member through a class: what to do now, for how long, and what comes next. */
export function ClassPlayer({ name, segments, groups, partNames, log, sex, hue, outside }: Props) {
  const navigate = useNavigate();
  const words = outside?.words ?? classWords;
  const [sound, changeSound] = useSoundChoice();
  /** While the sounds are open the class waits, and goes on after if it was running. */
  const [choosing, setChoosing] = useState<{ wasRunning: boolean } | null>(null);
  const [asking, setAsking] = useState(false);
  const userId = useAuth().user!.id;
  const { pathname, search } = useLocation();
  const plan = planOf(segments);
  /** The same class, left before it was over. It waits for a tap to go on. */
  const [left] = useState(() => {
    const open = readOpenClass(userId);
    return open?.plan === plan ? open : null;
  });
  const [ended, setEnded] = useState(left?.ended ?? false);
  const { elapsed, running, setRunning, jump, done, moved, finished, total } = useClassClock(segments, sound, { from: left });
  // Kept from the start, so saving again after a lost connection does not add the class twice.
  const [id] = useState(() => left?.id ?? crypto.randomUUID());
  const [date] = useState(() => left?.date ?? todayIso());
  const over = finished || ended;
  useTopOfPage(over);
  /** Saved, or left for good. */
  const closed = useRef(false);
  const second = Math.floor(elapsed);
  useEffect(() => {
    if (closed.current || elapsed === 0) return;
    keepOpenClass(userId, { path: pathname + search, id, date, plan, elapsed, done: done.current, moved: [...moved.current], ended, at: Date.now() });
    // Once a second is enough, and once more when the class stops.
  }, [second, running, ended]);
  const close = () => {
    closed.current = true;
    keepOpenClass(userId, null);
  };
  const leave = () => {
    close();
    navigate('/java-ime');
  };
  useScreenOn(running);
  const { workouts } = useWorkouts();
  const tour = useTour('class', { isNew: workouts?.length === 0, ready: !outside && workouts !== null && !running && elapsed === 0 });

  const played = () => Object.values(done.current).reduce((sum, s) => sum + s, 0);
  const save = useSubmit(async () => {
    if (!feeling.current && !outside) return;
    const exercises = log
      .map(({ plan: { id, name, kind, perSide, moves }, parts }) => ({
        id, name, kind, perSide,
        ...(moves && { moves: moves.filter((move) => (moved.current.get(move) ?? 0) >= LEAST_MOVE_SECONDS) }),
        ...outside?.extra?.(done.current),
        sets: [{ seconds: Math.round(parts.reduce((sum, part) => sum + (done.current[part] ?? 0), 0)) }],
      }))
      .filter((e) => e.sets[0].seconds > 0);
    await saveWorkout({ id, name, performed_on: date, minutes: Math.max(1, Math.round(played() / 60)), exercises, feeling: feeling.current });
    close();
    navigate('/kalendari', { replace: true, state: { saved: name } });
  });
  const feeling = useRef<Feeling>(null);
  const title = <title>{`${name}, Trupi365`}</title>;

  if (over) {
    const long = played() >= LEAST_SECONDS;
    const end = outside?.end(done.current) ?? { title: t('Bravo, e mbarove orën'), text: t('Si ishte? Sipas kësaj e përshtatim orën e ardhshme.') };
    return (
      <FormPage title={long ? end.title : name}>
        {title}
        <p className="lead">{long ? end.text : words.short}</p>
        {long && outside && <button type="button" className="button button--accent button--big" disabled={save.busy} onClick={() => save.submit()}>{save.busy ? t('Po ruhet…') : outside.save}</button>}
        {long && !outside && <Feelings busy={save.busy} onPick={(value) => { feeling.current = value; void save.submit(); }} />}
        <FormError message={save.error} />
        <div className="form__buttons"><button type="button" className="button button--quiet" disabled={save.busy} onClick={leave}>{long ? t('Dil pa e ruajtur') : t('Hap javën time')}</button></div>
      </FormPage>
    );
  }

  const { index, start, segment } = segmentAt(segments, elapsed);
  const inside = elapsed - start;
  const next = segments[index + 1];
  const { combination } = segment;
  const beatNow = segment.speed ? Math.floor((inside * segment.speed) / 60) % STEP_BEATS : null;
  const started = running || elapsed > 0;
  /** The start of the next step, or of the next round of a joined combination. */
  const skip = () => {
    let to = start + segment.seconds;
    for (let i = index + 1; combination?.joined && i < segments.length && segments[i].combination?.joined && segments[i].combination!.number === combination.number; i++) to += segments[i].seconds;
    jump(Math.min(to, total));
  };
  const back = () => {
    // The first tap goes to the start of this step, the second to the one before.
    jump(inside > 3 || index === 0 ? start : start - segments[index - 1].seconds);
  };
  const stop = () => {
    setRunning(false);
    if (played() < LEAST_SECONDS) leave();
    else setAsking(true);
  };
  const openSounds = () => {
    setChoosing({ wasRunning: running });
    setRunning(false);
  };

  const shown = segment.kind === 'rest' ? next : segment;
  const moves = hasStepFigure(shown?.id);
  const hasFigure = moves || (shown?.id !== undefined && figures[shown.id] !== undefined);
  const soon = [next?.id, ...(combination ? groups[combination.number].map((e) => e.id) : [])].filter((id) => id !== undefined);

  return (
    <section className="training lesson gutter" data-pace={segment.pace}>
      {title}
      <div className="training__top">
        <div className="lesson__line">
          <span>{started ? partNames[segment.part] : name}</span>
          <span>{t('Edhe {time}', { time: formatClock(Math.ceil(total - elapsed)) })}</span>
        </div>
        <div className="lesson__bar" aria-hidden="true"><i style={{ scale: `${elapsed / total} 1` }} /></div>
      </div>
      <div className={hasFigure ? 'training__columns' : 'training__columns lesson--text'}>
        {moves && <ClassFigure id={shown.id!} name={shown.name} beats={(inside * (segment.speed ?? STEP_SPEED)) / 60} soon={soon} hue={hue} />}
        {hasFigure && !moves && <ExerciseFigure id={shown.id!} name={shown.name} sex={sex} hue={hue} />}
        <div className="training__work">
          <div className="lesson__now" aria-live={segment.combination?.joined ? 'off' : 'polite'}>
            <h1>{segment.name}</h1>
            <p>{segment.how}</p>
          </div>
          {beatNow === null
            ? <p className="lesson__count" role="timer">{formatClock(Math.ceil(segment.seconds - inside))}</p>
            : <div className="lesson__beats" aria-hidden="true">{Array.from({ length: STEP_BEATS }, (_, i) => <i key={i} className={started && i === beatNow ? 'is-now' : undefined}>{i + 1}</i>)}</div>}
          {outside?.strip?.(index)}
          {combination ? (
            <>
              <p className="muted">{segment.note}</p>
              <ol className="lesson__steps">
                {groups[combination.number].map((e, i) => <li key={i} aria-current={i === combination.at ? 'step' : undefined}>{e.name}</li>)}
              </ol>
            </>
          ) : outside && !started ? <p className="muted">{outside.hint}</p> : (segment.note || next) && <p className="muted">{segment.note ?? t('Pastaj: {name}', { name: next.name })}</p>}

          {asking ? (
            <ConfirmBox label={words.stop} no={words.goOn} yes={t('Po, mbaroje')} onNo={() => { setAsking(false); setRunning(true); }} onYes={() => setEnded(true)}>
              <b>{words.sure}</b> {t('Ruhet koha që ke bërë.')}
            </ConfirmBox>
          ) : (
            <>
              <div className="training__buttons lesson__go">
                <button type="button" className="button button--accent button--big" onClick={() => setRunning(!running)}>{running ? t('Pauzë') : started ? t('Vazhdo') : t('Fillo')}</button>
              </div>
              <div className="form__buttons">
                {started && <button type="button" className="button button--quiet" onClick={back}>{t('Prapa')}</button>}
                {started && <button type="button" className="button button--quiet" onClick={skip}>{t('Kalo')}</button>}
                <button type="button" className="button button--quiet lesson__sound" onClick={openSounds}>{t('Zëri')}</button>
                {started && <button type="button" className="button button--quiet" onClick={stop}>{t('Mbaro tani')}</button>}
              </div>
            </>
          )}
          <StopSigns />
        </div>
      </div>
      {tour.open && <Tour name="class" onClose={tour.close} />}
      {choosing && <SoundSheet value={sound} canBeOff onChange={changeSound} onClose={() => { setChoosing(null); setRunning(choosing.wasRunning); }} />}
    </section>
  );
}
