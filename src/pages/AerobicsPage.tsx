import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import type { Profile } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { saveWorkout, useWorkouts } from '../account/workouts';
import { ClassFigure, hasStepFigure } from '../components/ClassFigure';
import { ConfirmBox } from '../components/ConfirmBox';
import { ExerciseFigure } from '../components/ExerciseFigure';
import { FormError, FormPage } from '../components/FormParts';
import { StopSigns } from '../components/StopSigns';
import { STEP_BEATS, feelingNames, steps } from '../data/aerobicsProgram';
import { figures } from '../data/figures';
import { sportLooks } from '../data/sportLooks';
import { buildAerobicsProgram, timeline, type AerobicsClass, type Segment } from '../lib/aerobics';
import { Beat } from '../lib/beat';
import { todayIso } from '../lib/date';
import { formatClock, type Feeling } from '../lib/training';
import { useSportColor } from '../lib/useSportColor';
import { className, classPlans } from '../lib/week';
import { t } from '../i18n';

export function AerobicsPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  const [params] = useSearchParams();
  useSportColor(account?.profile?.sport);
  const problem = error ?? history.error;
  if (problem) return <FormPage title={t('Orë aerobie')}><FormError message={problem} /></FormPage>;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (account.profile?.sport !== 'aerobics') return <Navigate to="/java-ime" replace />;
  const program = buildAerobicsProgram(account.profile, account.health, { today: todayIso(), workouts: history.workouts });
  // My week says why there is no program.
  if (program.status !== 'ready') return <Navigate to="/java-ime" replace />;
  return <Class lesson={(params.get('lloji') === 'hi-lo' && program.hiLo) || program.class} sex={account.profile.sex} />;
}

const partNames: Record<Segment['part'], string> = {
  warmUp: t('Ngrohje'), aerobics: t('Aerobi'), floor: t('Pilates dhe forcë'), coolDown: t('Qetësim dhe zgjatje'),
};

const SOUND = 'trupi365:rrahjet';
function readSound(): boolean {
  try { return localStorage.getItem(SOUND) !== 'off'; } catch { return true; }
}

/** Keeps the screen on while a class runs. Not every browser can. */
function useScreenOn(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let ended = false;
    const ask = () => navigator.wakeLock.request('screen').then((l) => { if (ended) void l.release(); else lock = l; }, () => {});
    // The browser lets go of it whenever the page is hidden.
    const again = () => { if (document.visibilityState === 'visible') void ask(); };
    void ask();
    document.addEventListener('visibilitychange', again);
    return () => { ended = true; document.removeEventListener('visibilitychange', again); void lock?.release(); };
  }, [on]);
}

const LONGEST_TICK = 5;

/** Runs through the class in real time. */
function useClassClock(segments: Segment[], sound: boolean) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const beat = useRef<Beat>(null);
  const total = useMemo(() => segments.reduce((sum, s) => sum + s.seconds, 0), [segments]);
  /** Seconds really done in each part. Skipping adds nothing. */
  const done = useRef<Partial<Record<Segment['part'], number>>>({});
  const position = useRef(0);

  useEffect(() => {
    if (!running) return;
    const player = (beat.current ??= new Beat());
    if (sound) player.start(position.current);
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      const seconds = (now - last) / 1000;
      last = now;
      // The device slept, so the member was not training.
      if (seconds > LONGEST_TICK) return setRunning(false);
      const { part } = segmentAt(segments, position.current).segment;
      done.current[part] = (done.current[part] ?? 0) + seconds;
      position.current = Math.min(total, position.current + seconds);
      setElapsed(position.current);
      if (position.current >= total) setRunning(false);
      else if (sound) player.plan(segments, position.current);
    };
    const timer = setInterval(tick, 40);
    return () => { clearInterval(timer); player.stop(); };
  }, [running, sound, segments, total]);

  useEffect(() => () => { beat.current?.close(); beat.current = null; }, []);

  const jump = useCallback((to: number) => {
    position.current = to;
    setElapsed(to);
    if (sound && running) beat.current?.start(to);
  }, [sound, running]);
  return { elapsed, running, setRunning, jump, done, finished: elapsed >= total, total };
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

function Class({ lesson, sex }: { lesson: AerobicsClass; sex: Profile['sex'] }) {
  const navigate = useNavigate();
  const segments = useMemo(() => timeline(lesson), [lesson.hiLo]);
  const [sound, setSound] = useState(readSound);
  const [asking, setAsking] = useState(false);
  const [ended, setEnded] = useState(false);
  const { elapsed, running, setRunning, jump, done, finished, total } = useClassClock(segments, sound);
  // Kept from the start, so saving again after a lost connection does not add the class twice.
  const [id] = useState(() => crypto.randomUUID());
  useScreenOn(running);

  const played = () => Object.values(done.current).reduce((sum, s) => sum + s, 0);
  const save = useSubmit(async () => {
    if (!feeling.current) return;
    const seconds: Record<string, number> = { aerobics: (done.current.warmUp ?? 0) + (done.current.aerobics ?? 0), 'aerobics-floor': done.current.floor ?? 0 };
    const exercises = classPlans(lesson)
      .map(({ id, name, kind, perSide }) => ({ id, name, kind, perSide, sets: [{ seconds: Math.round(seconds[id]) }] }))
      .filter((e) => e.sets[0].seconds > 0);
    await saveWorkout({ id, name: className(lesson), performed_on: todayIso(), minutes: Math.max(1, Math.round(played() / 60)), exercises, feeling: feeling.current });
    navigate('/kalendari', { replace: true, state: { saved: className(lesson) } });
  });
  const feeling = useRef<Feeling>(null);
  const title = <title>{`${className(lesson)}, Trupi365`}</title>;

  if (finished || ended) {
    const long = played() >= LEAST_SECONDS;
    return (
      <FormPage title={long ? t('Bravo, e mbarove orën') : t('Orë aerobie')}>
        {title}
        <p className="lead">{long ? t('Si ishte? Sipas kësaj e përshtatim orën e ardhshme.') : t('Ora ishte shumë e shkurtër për ta ruajtur.')}</p>
        {long && <div className="feelings">
          {(Object.keys(feelingNames) as Feeling[]).map((value) => (
            <button key={value} type="button" className="button button--quiet button--big" disabled={save.busy} onClick={() => { feeling.current = value; void save.submit(); }}>{feelingNames[value]}</button>
          ))}
        </div>}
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
  const changeSound = () => {
    setSound(!sound);
    try { localStorage.setItem(SOUND, sound ? 'off' : 'on'); } catch { /* The choice then lasts for this class. */ }
  };

  const shown = segment.kind === 'rest' ? next : segment;
  const moves = hasStepFigure(shown?.id);
  const hasFigure = moves || (shown?.id !== undefined && figures[shown.id] !== undefined);
  const soon = [next?.id, ...(combination ? lesson.combinations[combination.number] : [])].filter((id) => id !== undefined);

  return (
    <section className="training lesson gutter">
      {title}
      <div className="training__top">
        <div className="lesson__line">
          <span>{started ? partNames[segment.part] : className(lesson)}</span>
          <span>{t('Edhe {time}', { time: formatClock(Math.ceil(total - elapsed)) })}</span>
        </div>
        <div className="lesson__bar" aria-hidden="true"><i style={{ scale: `${elapsed / total} 1` }} /></div>
      </div>
      <div className={hasFigure ? 'training__columns' : 'training__columns lesson--text'}>
        {moves && <ClassFigure id={shown.id!} name={shown.name} beats={segment.speed ? (inside * segment.speed) / 60 : 0} soon={soon} />}
        {hasFigure && !moves && <ExerciseFigure id={shown.id!} name={shown.name} sex={sex} hue={sportLooks.aerobics.hue} />}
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
              <p className="muted">{combination.joined ? t('Tani i gjithë kombinimi, 8 rrahje për çdo hap.') : t('Mësoje hapin veç, pastaj i bashkojmë.')}</p>
              <ol className="lesson__steps">
                {lesson.combinations[combination.number].map((stepId, i) => <li key={stepId} aria-current={i === combination.at ? 'step' : undefined}>{steps[stepId].name}</li>)}
              </ol>
            </>
          ) : next && <p className="muted">{t('Pastaj: {name}', { name: next.name })}</p>}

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
                <button type="button" className="button button--quiet" aria-pressed={sound} onClick={changeSound}>{sound ? t('Ndale zërin') : t('Lësho zërin')}</button>
                {started && <button type="button" className="button button--quiet" onClick={stop}>{t('Mbaro tani')}</button>}
              </div>
            </div>
          )}
          <StopSigns />
        </div>
      </div>
    </section>
  );
}
