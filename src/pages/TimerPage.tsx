import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import { Before } from '../components/Before';
import { LoadProblem } from '../components/LoadProblem';
import { SoundSheet } from '../components/SoundSheet';
import { StopSigns } from '../components/StopSigns';
import { cautionsFor } from '../lib/cautions';
import { todayIso } from '../lib/date';
import { CLASSIC, limits, readTabata, tabataSeconds, tabataTimeline, type Tabata } from '../lib/tabata';
import { formatClock } from '../lib/training';
import { segmentAt, useClassClock } from '../lib/useClassClock';
import { useTopOfPage } from '../lib/useTopOfPage';
import { useRoom } from '../lib/useRoom';
import { loadKit, readKit, readSoundOn } from '../lib/sounds';
import { useSoundChoice } from '../lib/useSoundChoice';
import { useScreenOn } from '../lib/useScreenOn';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';

const SAVED = 'trupi365:tabata';
function readSaved(): Tabata {
  try { return readTabata(localStorage.getItem(SAVED)); } catch { return CLASSIC; }
}

/** A timer for work and rest in turns. The member chooses the times and does any exercise. */
export function TimerPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  useSportColor(account?.profile?.sport);
  useRoom('training');
  const [choice, setChoice] = useState(readSaved);
  const [open, setOpen] = useState(false);
  // The dial is at the top, and the button that opens it may be far below.
  useTopOfPage(open);
  // Ready before the member starts, so the first signal is not missed.
  useEffect(() => { if (readSoundOn()) loadKit(readKit()).catch(() => {}); }, []);
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={t('Kohëmatësi Tabata')} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const { profile, health } = account;
  if (!profile) return <Navigate to="/java-ime" replace />;
  // HIIT members use it for their own training, which already goes by their answers.
  const cautions = profile.sport === 'hiit' ? [] : cautionsFor('timer', profile, health, { today: todayIso(), workouts: history.workouts });

  const change = (next: Tabata) => {
    setChoice(next);
    try { localStorage.setItem(SAVED, JSON.stringify(next)); } catch { /* The choice then lasts while the page is open. */ }
  };
  return (
    <Before title={t('Kohëmatësi Tabata')} health={health} cautions={cautions}>
      <section className="training timer gutter">
        <title>{t('Kohëmatësi Tabata') + ', Trupi365'}</title>
        {open ? <Running choice={choice} onClose={() => setOpen(false)} /> : <Setup choice={choice} onChange={change} onStart={() => setOpen(true)} />}
      </section>
    </Before>
  );
}

const rows: { key: keyof Tabata; label: string; say: string; seconds?: true }[] = [
  { key: 'work', label: t('Punë'), say: t('Punë, sekonda'), seconds: true },
  { key: 'rest', label: t('Pushim'), say: t('Pushim, sekonda'), seconds: true },
  { key: 'rounds', label: t('Raunde'), say: t('Raunde') },
  { key: 'sets', label: t('Seri'), say: t('Seri') },
  { key: 'setRest', label: t('Pushimi mes serive'), say: t('Pushimi mes serive, sekonda'), seconds: true },
];

function Setup({ choice, onChange, onStart }: { choice: Tabata; onChange: (choice: Tabata) => void; onStart: () => void }) {
  const classic = JSON.stringify(choice) === JSON.stringify(CLASSIC);
  return (
    <div className="timer__columns">
      <div className="timer__dial">
        <Ring choice={choice} />
        <div className="timer__middle">
          <b className="timer__total">{formatClock(tabataSeconds(choice))}</b>
          <span>{t('gjithsej')}</span>
        </div>
      </div>
      <div className="timer__side">
        <h1>{t('Kohëmatësi Tabata')}</h1>
        <div className="timer__rows">
          {rows.filter(({ key }) => key !== 'setRest' || choice.sets > 1).map(({ key, label, say, seconds }) => {
            const { min, max, step } = limits[key];
            const value = choice[key];
            const put = (next: number) => onChange({ ...choice, [key]: next });
            return (
              <div className="timer__row" key={key}>
                <span aria-hidden="true">{label}</span>
                <b aria-hidden="true">{value}{seconds && ' s'}</b>
                <button type="button" aria-label={`${say}: ${t('Më pak')}`} disabled={value <= min} onClick={() => put(value - step)}>−</button>
                <input type="range" aria-label={say} {...{ min, max, step, value }} onChange={(e) => put(e.target.valueAsNumber)} />
                <button type="button" aria-label={`${say}: ${t('Më shumë')}`} disabled={value >= max} onClick={() => put(value + step)}>+</button>
              </div>
            );
          })}
        </div>
        <button type="button" className="button button--accent button--big" onClick={onStart}>{t('Fillo')}</button>
        <div className="timer__more">
          {!classic && <button type="button" className="button button--quiet" onClick={() => onChange(CLASSIC)}>{t('Kthe te Tabata 20/10')}</button>}
          <Link className="button button--quiet" to="/java-ime">{t('Kthehu te java ime')}</Link>
        </div>
        <p className="muted">{t('Ngrohu së paku 5 minuta para se të fillosh.')}</p>
        <StopSigns />
      </div>
    </div>
  );
}

function Running({ choice, onClose }: { choice: Tabata; onClose: () => void }) {
  const [sound, changeSound] = useSoundChoice();
  /** While the sounds are open the timer waits, and goes on after if it was running. */
  const [choosing, setChoosing] = useState<{ wasRunning: boolean } | null>(null);
  const segments = useMemo(() => tabataTimeline(choice), [choice]);
  // The tap that opened this also lets the browser make sounds.
  const { elapsed, running, setRunning, jump, total } = useClassClock(segments, sound, { atOnce: true });
  useScreenOn(running);
  const { index, start, segment } = segmentAt(segments, elapsed);

  if (segment.part === 'coolDown') {
    return (
      <div className="timer__columns" data-phase="end">
        <div className="timer__dial">
          <Ring choice={choice} done={choice.rounds} />
          <div className="timer__middle"><b className="timer__total">{formatClock(tabataSeconds(choice))}</b></div>
        </div>
        <div className="timer__side">
          <h1 role="status">{t('Bravo, e mbarove')}</h1>
          <p className="lead">{t('Tani ec ngadalë 3 minuta, derisa të qetësohet frymëmarrja.')}</p>
          <button type="button" className="button button--accent button--big" onClick={() => { jump(0); setRunning(true); }}>{t('Edhe një herë')}</button>
          <div className="timer__more">
            <button type="button" className="button button--quiet" onClick={onClose}>{t('Ndrysho kohën')}</button>
            <Link className="button button--quiet" to="/java-ime">{t('Kthehu te java ime')}</Link>
          </div>
        </div>
      </div>
    );
  }

  const inside = elapsed - start;
  const working = segment.kind === 'exercise';
  const { number, at } = segment.combination!;
  // A rest after work belongs to the round before it. The first one and the one between sets come before their round.
  const fresh = !working && segments[index - 1]?.combination?.number !== number;
  const done = fresh ? 0 : at + (inside + (working ? 0 : choice.work)) / (choice.work + choice.rest);
  const last = segments.at(-1)!.seconds;
  const back = () => jump(inside > 3 || index === 0 ? start : start - segments[index - 1].seconds);
  const openSounds = () => { setChoosing({ wasRunning: running }); setRunning(false); };
  return (
    <div className="timer__columns" data-phase={working ? 'work' : 'rest'}>
      <div className="timer__dial">
        <Ring choice={choice} done={done} />
        <div className="timer__middle">
          <h1 aria-live="polite">{segment.name}</h1>
          <b className="timer__seconds" role="timer">{Math.ceil(segment.seconds - inside)}</b>
        </div>
      </div>
      <div className="timer__side">
        <p className="timer__round">
          <b>{t('Raundi {number} nga {rounds}', { number: at + 1 + (working || fresh ? 0 : 1), rounds: choice.rounds })}</b>
          {choice.sets > 1 && <span>{t('Seria {number} nga {sets}', { number: number + 1, sets: choice.sets })}</span>}
          <span>{t('Edhe {time}', { time: formatClock(Math.ceil(total - last - elapsed)) })}</span>
        </p>
        <button type="button" className="button button--accent button--big" onClick={() => setRunning(!running)}>{running ? t('Pauzë') : t('Vazhdo')}</button>
        <div className="timer__more">
          <button type="button" className="button button--quiet" onClick={back}>{t('Prapa')}</button>
          <button type="button" className="button button--quiet" onClick={() => jump(start + segment.seconds)}>{t('Kalo')}</button>
          <button type="button" className="button button--quiet" onClick={openSounds}>{t('Zëri')}</button>
          <button type="button" className="button button--quiet" onClick={onClose}>{t('Ndrysho kohën')}</button>
        </div>
        <StopSigns />
      </div>
      {choosing && <SoundSheet value={sound} canBeOff onChange={changeSound} onClose={() => { setChoosing(null); setRunning(choosing.wasRunning); }} />}
    </div>
  );
}

/** The rounds of a set as a ring: a thick piece for each work and a thin one for each rest. `done` counts rounds, also parts of one. Without it, everything is lit. */
function Ring({ choice: { work, rest, rounds }, done = rounds }: { choice: Tabata; done?: number }) {
  const round = work + rest;
  const whole = rounds * round;
  const piece = (from: number, long: number) => ({ pathLength: whole, strokeDasharray: `${long} ${whole}`, strokeDashoffset: -from });
  const at = done * round;
  return (
    <svg className="timer__ring" viewBox="0 0 200 200" aria-hidden="true">
      <circle className="timer__disc" cx="100" cy="100" r="82" />
      <circle className="timer__rests" cx="100" cy="100" r="92" />
      {Array.from({ length: rounds }, (_, i) => {
        const from = i * round;
        const lit = Math.min(work, at - from);
        return (
          <g key={i}>
            <circle className="timer__work" cx="100" cy="100" r="92" {...piece(from, work)} />
            {lit > 0 && <circle className="timer__work is-lit" cx="100" cy="100" r="92" {...piece(from, lit)} />}
          </g>
        );
      })}
    </svg>
  );
}
