import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import type { Account } from '../account/data';
import { goals, labelOf, type Profile } from '../account/options';
import { useTests } from '../account/tests';
import calendar from '../assets/objects/calendar.webp';
import legs from '../assets/objects/legs.webp';
import medal from '../assets/objects/medal.webp';
import plates from '../assets/objects/progress.webp';
import tape from '../assets/objects/tape.webp';
import { useAccount } from '../account/useAccount';
import { useWeights } from '../account/weights';
import { useWorkouts } from '../account/workouts';
import { ExerciseName } from '../components/ExerciseName';
import { LoadProblem } from '../components/LoadProblem';
import { ExerciseStill } from '../components/ExerciseStill';
import { Icon } from '../components/Icon';
import { More } from '../components/More';
import { PicLink } from '../components/Pic';
import { Poster } from '../components/Poster';
import { GoalSheet } from '../components/PartForms';
import { WeightSheet } from '../components/ProgressSheets';
import { Rich } from '../components/Rich';
import { Tape } from '../components/Tape';
import { TestCard } from '../components/TestCard';
import { isExtra } from '../data/plans';
import { parseWeight } from '../lib/body';
import { formatDate, todayIso } from '../lib/date';
import { daysBetween, liftsOf, recentWeights, targetOf, targetRule, trainedWeeks, type Lift, type WeightNote } from '../lib/goal';
import { daysToTrain } from '../lib/ownProgram';
import { formatNumber } from '../lib/text';
import type { TestResult } from '../lib/startTest';
import type { SavedWorkout } from '../lib/training';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';

/** The goal, and how far the member has come. */
export function ProgressPage() {
  const { account, error, reload } = useAccount({ remembered: true });
  const history = useWorkouts({ remembered: true });
  const weights = useWeights({ remembered: true });
  const tests = useTests({ remembered: true });
  useSportColor(account?.profile?.sport);
  useRoom('progress');
  const problem = error ?? history.error ?? weights.error ?? tests.error;
  if (problem) return <LoadProblem title={t('Progresi')} message={problem} />;
  if (!account || !history.workouts || !weights.notes || !tests.tests) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (!account.profile) return <Navigate to="/fillimi" replace />;
  // A new weight also changes the profile.
  const reloadWeights = async () => { await Promise.all([weights.reload(), reload()]); };
  return <Progress account={account} profile={account.profile} workouts={history.workouts} notes={weights.notes} tests={tests.tests} {...{ reload, reloadWeights }} reloadTests={tests.reload} />;
}

interface Props {
  account: Account;
  profile: Profile;
  workouts: SavedWorkout[];
  notes: WeightNote[];
  tests: TestResult[];
  reload: () => Promise<void>;
  reloadTests: () => Promise<void>;
  reloadWeights: () => Promise<void>;
}

function Progress({ account, profile, workouts, notes, tests, reload, reloadWeights, reloadTests }: Props) {
  const { health, own } = account;
  const today = todayIso();
  const target = targetOf(profile, health);
  const [changing, setChanging] = useState(false);
  // The weight comes first only for those who want to lose some, and for whom that is a good idea now.
  const weightFirst = profile.goal === 'weight' && targetRule(profile, health) !== 'no';
  const wantsStrength = profile.goal === 'strength' || profile.goal === 'muscle';
  const lifts = liftsOf(workouts, today);
  const weight = <Weight key="weight" {...{ notes, target, today }} date={profile.target_date} start={profile.weight_kg} reload={reloadWeights} />;
  const strength = (lifts.length > 0 || wantsStrength) && <Strength key="strength" lifts={lifts} />;
  const trained = <Trained key="trained" dates={workouts.filter((w) => !isExtra(w.name)).map((w) => w.performed_on)} planned={daysToTrain(own, profile, health, { today, workouts })} today={today} />;
  /** The exercise that grew the most, in kilograms. */
  const [top] = lifts.filter((l) => l.measure === 'kg').map((l) => ({ name: l.name, more: Math.round((l.points[l.points.length - 1] - l.points[0]) * 10) / 10 })).filter((l) => l.more > 0).sort((a, b) => b.more - a.more);
  const count = workouts.filter((w) => !isExtra(w.name)).length;
  return (
    <section className="progress">
      <title>{t('Progresi, Trupi365')}</title>
      <Poster title={t('Progresi')} image={plates} hero={top ? <>+{formatNumber(top.more)}<small>kg</small></> : count} className="progress__poster" size={[430, 900]} out={[70, 34]}>
        <p>{top ? top.name : t('stërvitje')}</p>
        <GoalCard {...{ profile, target, today }} onChange={() => setChanging(true)} />
      </Poster>
      <div className="pics progress__pics">
        <PicLink to="/progresi/rekordet" colors="progress" image={medal} size={180} title={t('Rekordet')} />
        <PicLink to="/progresi/muskujt" colors="progress" image={legs} size={180} title={t('Muskujt')} />
        <PicLink to="/progresi/muaji" colors="progress" image={calendar} size={210} title={t('Muaji')} />
        <PicLink to="/progresi/masat" colors="progress" image={tape} size={190} title={t('Masat e trupit')} />
      </div>
      <div className="progress__parts">{weightFirst ? [weight, trained, strength] : wantsStrength ? [strength, trained, weight] : [trained, strength, weight]}<TestCard tests={tests} reload={reloadTests} /></div>
      {/* Outside the poster, so the window looks the same as on "Profili im". */}
      {changing && <GoalSheet {...{ profile, health, reload }} onClose={() => setChanging(false)} />}
    </section>
  );
}

function goalName({ goal, sex }: Profile): string {
  if (goal === 'strength') return sex === 'f' ? t('Të bëhem më e fortë') : t('Të bëhem më i fortë');
  return labelOf(goals, goal);
}

function dateText(date: string | null, today: string): string {
  if (!date) return t('Pa datë. Mund ta shtosh kur të duash.');
  const days = daysBetween(today, date);
  if (days < 0) return t('Data ishte {date}. Zgjidh një të re kur të duash.', { date: formatDate(date) });
  if (days === 0) return t('Sot është dita që zgjodhe.');
  return days < 14 ? t('Deri më {date}, edhe {days} ditë.', { date: formatDate(date), days }) : t('Deri më {date}, edhe {weeks} javë.', { date: formatDate(date), weeks: Math.floor(days / 7) });
}

function GoalCard({ profile, target, today, onChange }: Pick<Props, 'profile'> & { target: number | null; today: string; onChange: () => void }) {
  const reached = target !== null && profile.weight_kg !== null && profile.weight_kg <= target;
  return (
    <div className="progress__goal">
      <Icon name="progress" />
      <div>
        <h2>{goalName(profile)}</h2>
        {target !== null && <p>{reached ? t('E arrite peshën që synove, {kg} kg.', { kg: formatNumber(target) }) : t('Deri te {kg} kg.', { kg: formatNumber(target) })}</p>}
        <p>{dateText(profile.target_date, today)}</p>
      </div>
      <button type="button" className="button button--quiet button--small" aria-haspopup="dialog" aria-label={t('Ndrysho qëllimin')} onClick={onChange}><Icon name="edit" />{t('Ndrysho')}</button>
    </div>
  );
}

/** A small line through all values, from left to right. */
function Line({ values, width, height }: { values: number[]; width: number; height: number }) {
  const pad = 7;
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const last = values.length - 1;
  const x = (i: number) => pad + (i / (last || 1)) * (width - 2 * pad);
  // The same value all the time is a line in the middle.
  const y = (value: number) => (high === low ? height / 2 : pad + ((high - value) / (high - low)) * (height - 2 * pad));
  return (
    <svg className="line" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path className="line__values" d={values.map((value, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(value).toFixed(1)}`).join('')} />
      <circle className="line__now" cx={x(last)} cy={y(values[last])} r="5" />
    </svg>
  );
}

/** The weights from the first note until now, and the way that is left to the target. */
function Way({ values, at, target, left, label, from, to }: { values: number[]; at: number[]; target: number | null; left: number; label: string; from: string; to: string }) {
  const [width, height, top, bottom] = [390, 232, 38, 188];
  const days = at[at.length - 1] || 1;
  // Without a day to reach it, the target stands at the end. The past keeps enough room to be read.
  const now = target === null ? width - 24 : (width - 44) * Math.min(0.78, Math.max(0.4, left > 0 ? days / (days + left) : 0.62));
  const all = target === null ? values : [...values, target];
  const [low, high] = [Math.min(...all), Math.max(...all)];
  const x = (day: number) => (day / days) * now;
  const y = (value: number) => (high === low ? (top + bottom) / 2 : top + ((high - value) / (high - low)) * (bottom - top));
  const line = values.map((value, i) => `${i ? 'L' : 'M'}${x(at[i]).toFixed(1)} ${y(value).toFixed(1)}`).join('');
  const last = y(values[values.length - 1]);
  const end = width - 44;
  return (
    <svg className="way" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <path className="way__area" d={`${line}V${height}H0Z`} />
      <path className="way__line" d={line} />
      {target !== null && (
        <>
          <path className="way__left" d={`M${now} ${last}L${end} ${y(target)}`} />
          <path className="way__end" d={`M${end} ${y(target)}V${height}`} />
          <circle className="way__target" cx={end} cy={y(target)} r="6" />
          <text className="way__kg" x={end + 6} y={y(target) - 16} textAnchor="middle">{formatNumber(target)} kg</text>
        </>
      )}
      <circle className="way__now" cx={now} cy={last} r="9" />
      <text x="20" y={height - 12}>{from}</text>
      <text x={now - 10} y={height - 12} textAnchor="end">{to}</text>
    </svg>
  );
}

/** Half a kilogram per mark. Finer weights can be typed. */
const KG = { step: 0.5, min: 30, max: 350, long: 4, start: 70 };

function Weight({ notes, target, date, today, start, reload }: { notes: WeightNote[]; target: number | null; date: string | null; today: string; start: number | null; reload: () => Promise<void> }) {
  const [open, setOpen] = useState<WeightNote | 'new' | null>(null);
  const [text, setText] = useState(() => formatNumber(notes[notes.length - 1]?.kg ?? start ?? 70));
  const shown = recentWeights(notes, today);
  const [first] = shown;
  const last = shown[shown.length - 1];
  const change = last ? Math.round((last.kg - first.kg) * 10) / 10 : 0;
  const kg = formatNumber(Math.abs(change));
  return (
    <div className="progress__part progress__part--weight">
      <div className="panel-title"><h2>{t('Pesha')}</h2>{shown.length > 1 && <span>{t('që nga {date}', { date: formatDate(first.noted_on) })}</span>}</div>
      {last ? (
        <p className="progress__number">
          <b>{formatNumber(last.kg)} <small>kg</small></b>
          <span>{shown.length < 2 ? formatDate(last.noted_on) : change < 0 ? t('{kg} kg më pak', { kg }) : change > 0 ? t('{kg} kg më shumë', { kg }) : t('Njësoj si në fillim')}</span>
        </p>
      ) : <p>{t('Mund ta shënosh peshën, por nuk është e detyrueshme. Anëtarët e tjerë dhe administratorët nuk e shohin në panel.')}</p>}
      {shown.length > 1 && (
        <div>
          <Way
            values={shown.map((n) => n.kg)} at={shown.map((n) => daysBetween(first.noted_on, n.noted_on))} target={target !== null && last.kg > target ? target : null} left={date ? daysBetween(last.noted_on, date) : 0}
            label={t('Pesha nga {from} deri më {to}: nga {first} kg në {last} kg.', { from: formatDate(first.noted_on), to: formatDate(last.noted_on), first: formatNumber(first.kg), last: formatNumber(last.kg) })}
            from={formatDate(first.noted_on).slice(0, 5)} to={formatDate(last.noted_on).slice(0, 5)}
          />
        </div>
      )}
      <Tape scale={KG} text={text} value={parseWeight(text)} unit="kg" label={t('Pesha (kg)')} format={formatNumber} inputMode="decimal" onChange={setText} />
      <button type="button" className="button button--accent" aria-haspopup="dialog" onClick={() => setOpen('new')}><Icon name="plus" />{t('Shëno peshën')}</button>
      {notes.length > 0 && (
        <div className="folds">
          <More title={t('Shënimet e peshës')}>
            <ul className="day-list">
              {[...notes].reverse().map((note) => (
                <li key={note.noted_on}>
                  <span>{formatNumber(note.kg)} kg<small>{formatDate(note.noted_on)}</small></span>
                  <button type="button" className="button button--quiet" aria-label={t('Ndrysho: {kg} kg, {date}', { kg: formatNumber(note.kg), date: formatDate(note.noted_on) })} onClick={() => setOpen(note)}>{t('Ndrysho')}</button>
                </li>
              ))}
            </ul>
          </More>
        </div>
      )}
      {open && <WeightSheet saved={open === 'new' ? null : open} first={text} onSaved={reload} onClose={() => setOpen(null)} />}
    </div>
  );
}

const amounts = {
  kg: (values: Record<string, string>) => <Rich text="nga {from} në <b>{to} kg</b>" values={values} />,
  reps: (values: Record<string, string>) => <Rich text="nga {from} në <b>{to} përsëritje</b>" values={values} />,
  seconds: (values: Record<string, string>) => <Rich text="nga {from} në <b>{to} s</b>" values={values} />,
};

/** Exercises shown until someone asks for all. */
const FEW = 3;

function Strength({ lifts }: { lifts: Lift[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? lifts : lifts.slice(0, FEW);
  const from = shown.map((l) => l.from).sort()[0];
  return (
    <div className="progress__part">
      <div className="panel-title"><h2>{t('Forca')}</h2>{from && <span>{t('që nga {date}', { date: formatDate(from) })}</span>}</div>
      {lifts.length === 0 ? <p>{t('Kur ta bësh të njëjtin ushtrim në dy javë të ndryshme, këtu shihet sa je forcuar.')}</p> : (
        <>
          <ul className="lifts">
            {shown.map(({ id, name, measure, points }) => (
              <li key={id}>
                {/* The name beside it is the same link. */}
                <Link to={`/progresi/ushtrimi/${id}`} aria-hidden="true" tabIndex={-1}><ExerciseStill id={id} /></Link>
                <p><Link className="lifts__name" to={`/progresi/ushtrimi/${id}`}><ExerciseName id={id} name={name} /></Link><span>{amounts[measure]({ from: formatNumber(points[0]), to: formatNumber(points[points.length - 1]) })}</span></p>
                <Line values={points} width={96} height={44} />
              </li>
            ))}
          </ul>
          <p className="muted">{t('Seria më e mirë e javës së parë dhe e javës së fundit.')}</p>
          {lifts.length > FEW && <button type="button" className="button button--quiet" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t('Vetëm të parat') : t('Të gjitha ushtrimet')}</button>}
        </>
      )}
    </div>
  );
}

function Trained({ dates, planned, today }: { dates: string[]; planned: number; today: string }) {
  const weeks = trainedWeeks(dates, planned, today);
  return (
    <div className="progress__part">
      <div className="panel-title"><h2>{t('Stërvitjet e bëra')}</h2>{weeks.length > 0 && <span>{weeks.length < 8 ? t('që nga {date}', { date: formatDate(weeks[0].monday) }) : t('8 javët e fundit')}</span>}</div>
      {weeks.length === 0 ? <p><Rich text="Mbaroje stërvitjen e parë dhe këtu shihet çdo javë. <a>Hap javën time</a>" tags={{ a: <Link to="/java-ime" /> }} /></p> : (
        <>
          <p className="progress__number"><b>{weeks.reduce((sum, w) => sum + w.done, 0)}</b><span>{t('nga {planned} ditë të planifikuara', { planned: planned * weeks.length })}</span></p>
          <ol className="trained">
            {weeks.map(({ monday, done }, i) => (
              <li key={monday} aria-label={t('Java që nis më {date}: {done} nga {planned} ditë', { date: formatDate(monday), done, planned })}>
                {Array.from({ length: planned }, (_, n) => <i key={n} className={planned - n <= done ? 'is-done' : undefined} />)}
                <small>{i === weeks.length - 1 ? t('Tani') : i === 0 ? formatDate(monday).slice(0, 5) : ''}</small>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
