import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { Profile } from '../account/options';
import { useSubmit } from '../account/useSubmit';
import { saveWorkout } from '../account/workouts';
import { STEP_BEATS } from '../data/aerobicsProgram';
import { figures } from '../data/figures';
import type { Segment } from '../lib/aerobics';
import { Beat } from '../lib/beat';
import { todayIso } from '../lib/date';
import { formatClock, type ExercisePlan, type Feeling } from '../lib/training';
import { keepKit, keepSoundOn, loadKit, readKit, readSoundOn, type Kit } from '../lib/sounds';
import { useScreenOn } from '../lib/useScreenOn';
import { ClassFigure, hasStepFigure } from './ClassFigure';
import { ConfirmBox } from './ConfirmBox';
import { ExerciseFigure } from './ExerciseFigure';
import { Feelings } from './Feelings';
import { FormError, FormPage } from './FormParts';
import { SoundSheet } from './SoundSheet';
import { StopSigns } from './StopSigns';
import { t } from '../i18n';

/** Beats a minute for the figure of a step without a beat of its own. */
const STEP_SPEED = 140;

const LONGEST_TICK = 5;

/** Runs through the class in real time. */
function useClassClock(segments: Segment[], sound: boolean, kit: Kit) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const beat = useRef<Beat>(null);
  const total = useMemo(() => segments.reduce((sum, s) => sum + s.seconds, 0), [segments]);
  /** Seconds really done in each part. Skipping adds nothing. */
  const done = useRef<Partial<Record<Segment['part'], number>>>({});
  /** The same for each exercise, without the warm-up. */
  const moved = useRef(new Map<string, number>());
  const position = useRef(0);

  useEffect(() => {
    if (!running) return;
    const player = (beat.current ??= new Beat());
    if (sound) void player.start(position.current, kit);
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      const seconds = (now - last) / 1000;
      last = now;
      // The device slept, so the member was not training.
      if (seconds > LONGEST_TICK) return setRunning(false);
      const { part, id } = segmentAt(segments, position.current).segment;
      done.current[part] = (done.current[part] ?? 0) + seconds;
      if (id && part !== 'warmUp') moved.current.set(id, (moved.current.get(id) ?? 0) + seconds);
      position.current = Math.min(total, position.current + seconds);
      setElapsed(position.current);
      if (position.current >= total) setRunning(false);
      else if (sound) player.plan(segments, position.current);
    };
    const timer = setInterval(tick, 40);
    return () => { clearInterval(timer); player.stop(); };
  }, [running, sound, kit, segments, total]);

  // Ready before the member starts, so the first beat is not missed.
  useEffect(() => { if (sound) loadKit(kit).catch(() => {}); }, [sound, kit]);
  useEffect(() => () => { beat.current?.close(); beat.current = null; }, []);

  const jump = useCallback((to: number) => {
    position.current = to;
    setElapsed(to);
    if (sound && running) void beat.current?.start(to, kit);
  }, [sound, kit, running]);
  return { elapsed, running, setRunning, jump, done, moved, finished: elapsed >= total, total };
}

function segmentAt(segments: Segment[], elapsed: number): { index: number; start: number; segment: Segment } {
  let start = 0;
  for (let index = 0; index < segments.length; index++) {
    const segment = segments[index];
    if (elapsed < start + segment.seconds || index === segments.length - 1) return { index, start, segment };
    start += segment.seconds;
  }
  throw new Error('A class without segments');
}

/** Less than this is not worth writing down. */
const LEAST_SECONDS = 60;
/** An exercise that was skipped sooner than this did not work a muscle. */
const LEAST_MOVE_SECONDS = 5;

type Part = Segment['part'];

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
}

/** Leads the member through a class: what to do now, for how long, and what comes next. */
export function ClassPlayer({ name, segments, groups, partNames, log, sex, hue }: Props) {
  const navigate = useNavigate();
  const [sound, setSound] = useState(readSoundOn);
  const [kit, setKit] = useState(readKit);
  /** While the sounds are open the class waits, and goes on after if it was running. */
  const [choosing, setChoosing] = useState<{ wasRunning: boolean } | null>(null);
  const [asking, setAsking] = useState(false);
  const [ended, setEnded] = useState(false);
  const { elapsed, running, setRunning, jump, done, moved, finished, total } = useClassClock(segments, sound, kit);
  // Kept from the start, so saving again after a lost connection does not add the class twice.
  const [id] = useState(() => crypto.randomUUID());
  useScreenOn(running);

  const played = () => Object.values(done.current).reduce((sum, s) => sum + s, 0);
  const save = useSubmit(async () => {
    if (!feeling.current) return;
    const exercises = log
      .map(({ plan: { id, name, kind, perSide, moves }, parts }) => ({
        id, name, kind, perSide,
        ...(moves && { moves: moves.filter((move) => (moved.current.get(move) ?? 0) >= LEAST_MOVE_SECONDS) }),
        sets: [{ seconds: Math.round(parts.reduce((sum, part) => sum + (done.current[part] ?? 0), 0)) }],
      }))
      .filter((e) => e.sets[0].seconds > 0);
    await saveWorkout({ id, name, performed_on: todayIso(), minutes: Math.max(1, Math.round(played() / 60)), exercises, feeling: feeling.current });
    navigate('/kalendari', { replace: true, state: { saved: name } });
  });
  const feeling = useRef<Feeling>(null);
  const title = <title>{`${name}, Trupi365`}</title>;

  if (finished || ended) {
    const long = played() >= LEAST_SECONDS;
    return (
      <FormPage title={long ? t('Bravo, e mbarove orën') : name}>
        {title}
        <p className="lead">{long ? t('Si ishte? Sipas kësaj e përshtatim orën e ardhshme.') : t('Ora ishte shumë e shkurtër për ta ruajtur.')}</p>
        {long && <Feelings busy={save.busy} onPick={(value) => { feeling.current = value; void save.submit(); }} />}
        <FormError message={save.error} />
        <p><Link to="/java-ime">{long ? t('Dil pa e ruajtur') : t('Hap javën time')}</Link></p>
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
    if (played() < LEAST_SECONDS) navigate('/java-ime');
    else setAsking(true);
  };
  const openSounds = () => {
    setChoosing({ wasRunning: running });
    setRunning(false);
  };
  const changeSound = (value: Kit | null) => {
    setSound(value !== null);
    keepSoundOn(value !== null);
    if (!value) return;
    setKit(value);
    keepKit(value);
  };

  const shown = segment.kind === 'rest' ? next : segment;
  const moves = hasStepFigure(shown?.id);
  const hasFigure = moves || (shown?.id !== undefined && figures[shown.id] !== undefined);
  const soon = [next?.id, ...(combination ? groups[combination.number].map((e) => e.id) : [])].filter((id) => id !== undefined);

  return (
    <section className="training lesson gutter">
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
          {combination ? (
            <>
              <p className="muted">{segment.note}</p>
              <ol className="lesson__steps">
                {groups[combination.number].map((e, i) => <li key={i} aria-current={i === combination.at ? 'step' : undefined}>{e.name}</li>)}
              </ol>
            </>
          ) : (segment.note || next) && <p className="muted">{segment.note ?? t('Pastaj: {name}', { name: next.name })}</p>}

          {asking ? (
            <ConfirmBox label={t('Mbaro orën')} no={t('Vazhdo orën')} yes={t('Po, mbaroje')} onNo={() => { setAsking(false); setRunning(true); }} onYes={() => setEnded(true)}>
              <b>{t('Ta mbarojmë orën këtu?')}</b> {t('Ruhet koha që ke bërë.')}
            </ConfirmBox>
          ) : (
            <div className="training__buttons">
              <button type="button" className="button button--accent button--big" onClick={() => setRunning(!running)}>{running ? t('Pauzë') : started ? t('Vazhdo') : t('Fillo')}</button>
              <div className="form__buttons">
                {started && <button type="button" className="button button--quiet" onClick={back}>{t('Prapa')}</button>}
                {started && <button type="button" className="button button--quiet" onClick={skip}>{t('Kalo')}</button>}
                <button type="button" className="button button--quiet" onClick={openSounds}>{t('Zëri')}</button>
                {started && <button type="button" className="button button--quiet" onClick={stop}>{t('Mbaro tani')}</button>}
              </div>
            </div>
          )}
          <StopSigns />
        </div>
      </div>
      {choosing && <SoundSheet value={sound ? kit : null} canBeOff onChange={changeSound} onClose={() => { setChoosing(null); setRunning(choosing.wasRunning); }} />}
    </section>
  );
}
