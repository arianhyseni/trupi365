import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import medal from '../assets/objects/medal.webp';
import { loadCompetition, saveCompetition, saveMax } from '../account/data';
import { errorMessage } from '../account/messages';
import { readOwnDraft, keepOwnDraft } from '../account/ownDraft';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { useUserId } from '../account/useUserId';
import { useWorkouts } from '../account/workouts';
import type { SavedHealth } from '../account/options';
import { Choice } from '../components/Choice';
import { ConfirmBox } from '../components/ConfirmBox';
import { DateField } from '../components/DateField';
import { ExerciseStill } from '../components/ExerciseStill';
import { FormError } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { Icon } from '../components/Icon';
import { Stepper } from '../components/OwnSheets';
import { MaxField } from '../components/PlanSheets';
import { PlanStrip } from '../components/PlanStrip';
import { Poster } from '../components/Poster';
import { pages } from '../data/pages';
import { Sheet } from '../components/Sheet';
import { formatDate, todayIso } from '../lib/date';
import { programName } from '../lib/ownProgram';
import { estimatedMax } from '../lib/ownRules';
import { PLATE, bestLift, competitionPlan, exerciseOf, liftIds, liftNames, mayCompete, planWeeks, suggestedAttempts, totalOf, withAttempt, type Attempt, type Competition, type LiftId, type Style } from '../lib/powerlifting';
import { stageOf, type Stage } from '../lib/program';
import { daysBetween } from '../lib/goal';
import { formatNumber } from '../lib/text';
import { useUnit, weightText } from '../lib/units';
import { useSportColor } from '../lib/useSportColor';
import { mayTrain } from '../lib/week';
import { offerUndo } from '../account/undo';
import { t } from '../i18n';
import { NEW_PROGRAM } from './OwnProgramPage';

/** A competition is in kilograms everywhere, also for members who train in pounds. */
const inKg = (kg: number) => `${formatNumber(kg)}\u00a0kg`;

export function PowerliftingPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  const [competition, setCompetition] = useState<Competition | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  useSportColor(account?.profile?.sport);
  useEffect(() => { loadCompetition().then(setCompetition, (e) => setLoadError(errorMessage(e))); }, []);
  const problem = error ?? history.error ?? loadError;
  if (problem) return <LoadProblem title={t('Powerlifting')} message={problem} />;
  if (!account || !history.workouts || competition === undefined) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const { profile, health, maxes } = account;
  if (!profile) return <Navigate to="/fillimi" replace />;
  if (!mayTrain(health)) return <Navigate to="/java-ime" replace />;
  return <Powerlifting typed={maxes} health={health} stage={stageOf(profile, health, { today: todayIso(), workouts: history.workouts })} saved={competition} />;
}

interface Props {
  typed: Record<string, number>;
  health: SavedHealth | null;
  stage: Stage;
  saved: Competition | null;
}

function Powerlifting({ typed, health, stage, saved }: Props) {
  useUnit();
  const [competition, setCompetition] = useState(saved);
  const [maxes, setMaxes] = useState(typed);
  const [style, setStyle] = useState<Style>(saved?.attempts.style ?? (typed.sumoDeadlift && !typed.deadlift ? 'sumoDeadlift' : 'deadlift'));
  const [open, setOpen] = useState<LiftId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const estimates = Object.fromEntries(liftIds.map((lift) => [lift, estimatedMax(exerciseOf(lift, style), stage.training)])) as Record<LiftId, number | null>;
  const maxOf = (lift: LiftId) => maxes[exerciseOf(lift, style)] ?? estimates[lift];
  const total = totalOf(liftIds.map(maxOf));

  const closeMax = () => {
    const id = exerciseOf(open!, style);
    setOpen(null);
    if (maxes[id] === typed[id]) return;
    setError(null);
    saveMax(id, maxes[id] ?? null).catch((e) => setError(errorMessage(e)));
  };
  const id = open && exerciseOf(open, style);
  return (
    <section className="power">
      <title>{t('{name}, Trupi365', { name: t('Powerlifting') })}</title>
      <Poster title={t('Powerlifting')} image={medal} hero={total === null ? undefined : weightText(total)} size={[200, 400]} out={[70, 0]} back={pages.own}>
        <p>{total === null ? t('Shkruaj maksimumin për tri ngritjet') : t('Totali i tri ngritjeve')}</p>
      </Poster>
      <div className="week-part power__columns">
        <section className="card" aria-label={t('Tri ngritjet')}>
          <h2>{t('Tri ngritjet')}</h2>
          <ul className="power__lifts">
            {liftIds.map((lift) => {
              const max = maxOf(lift);
              return (
                <li key={lift}>
                  <button type="button" aria-haspopup="dialog" onClick={() => setOpen(lift)}>
                    <ExerciseStill id={exerciseOf(lift, style)} />
                    <span><b>{liftNames[lift]}</b><small>{maxes[exerciseOf(lift, style)] ? t('Maksimumi yt') : max ? t('Vlerësim nga stërvitjet') : t('Shkruaje')}</small></span>
                    <strong>{max ? weightText(max) : '–'}</strong>
                  </button>
                </li>
              );
            })}
          </ul>
          <Choice label={t('Ngritja nga toka')} options={[{ value: 'deadlift', label: t('Klasike') }, { value: 'sumoDeadlift', label: t('Sumo') }]} value={style} onChange={setStyle} />
          <FormError message={error} />
        </section>
        <CompetitionCard competition={competition} style={style} maxOf={maxOf} stage={stage} health={health} onChange={setCompetition} />
      </div>
      {id && (
        <Sheet title={liftNames[open!]} onClose={closeMax}>
          <MaxField id={id} max={maxes[id] ?? null} estimate={estimates[open!]} onMax={(kg) => setMaxes(({ [id]: _, ...rest }) => (kg === null ? rest : { ...rest, [id]: kg }))} />
          <button type="button" className="button button--accent button--big own__done" onClick={closeMax}>{t('Në rregull')}</button>
        </Sheet>
      )}
    </section>
  );
}

interface CompetitionProps extends Omit<Props, 'typed' | 'saved'> {
  competition: Competition | null;
  style: Style;
  maxOf: (lift: LiftId) => number | null;
  onChange: (competition: Competition | null) => void;
}

/** The day of the competition, the plan until then and the three attempts for each lift. */
function CompetitionCard({ competition, style, maxOf, stage, health, onChange }: CompetitionProps) {
  const userId = useUserId();
  const navigate = useNavigate();
  const today = stage.training.today;
  const [date, setDate] = useState<string | null>(competition?.held_on ?? null);
  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState<{ lift: LiftId; at: number } | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const keep = async (next: Competition | null) => {
    const before = competition;
    onChange(next);
    setError(null);
    try {
      await saveCompetition(userId, next);
      if (!next && before) offerUndo(t('Gara u hoq'), formatDate(before.held_on), async () => { await saveCompetition(userId, before); onChange(before); });
    } catch (e) {
      onChange(before);
      setError(errorMessage(e));
    }
  };
  const save = useSubmit(async () => { if (date) { await keep({ held_on: date, attempts: { ...competition?.attempts, style } }); setEditing(false); } });

  if (!competition || editing) return (
    <form className="card form" onSubmit={save.submit}>
      <h2>{t('Gara')}</h2>
      <DateField label={t('Dita e garës')} value={date} min={today} required onChange={setDate} />
      <FormError message={error} />
      <div className="form__buttons">
        {editing && <button type="button" className="button button--quiet" onClick={() => { void keep(null); setDate(null); setEditing(false); }}>{t('Hiqe garën')}</button>}
        <button className="button button--accent" disabled={save.busy || !date}>{save.busy ? t('Po ruhet…') : t('Ruaj')}</button>
      </div>
    </form>
  );

  const { held_on, attempts } = competition;
  const left = daysBetween(today, held_on);
  const attemptsOf = (lift: LiftId): Attempt[] | null => {
    const max = maxOf(lift);
    return attempts[lift] ?? (max ? suggestedAttempts(max) : null);
  };
  const setAttempt = (lift: LiftId, at: number, change: Partial<Attempt>) => void keep({ held_on, attempts: { ...attempts, style, [lift]: withAttempt(attemptsOf(lift)!, at, change) } });
  const best = liftIds.map((lift) => bestLift(attempts[lift]));
  const total = totalOf(best);
  const chosen = picked && attemptsOf(picked.lift)?.[picked.at];
  const ready = mayCompete(stage, health, style);
  const plan = competitionPlan(today, held_on, style);
  const old = waiting ? readOwnDraft(userId, null) : null;
  const begin = () => { keepOwnDraft(userId, null, null); navigate(`/programi-im/${NEW_PROGRAM}`, { state: { template: plan } }); };

  return (
    <section className="card power__day" aria-label={t('Gara')}>
      <div className="own__top">
        <div>
          <h2>{left > 1 ? t('Edhe {days} ditë', { days: left }) : left === 1 ? t('Nesër') : left === 0 ? t('Sot është gara') : t('Gara')}</h2>
          <p className="muted">{t('Gara më {date}', { date: formatDate(held_on) })}</p>
        </div>
        <button type="button" className="button button--quiet" onClick={() => setEditing(true)}>{t('Ndrysho')}</button>
      </div>

      {left >= 0 && (ready && plan ? (
        <div className="power__plan">
          <PlanStrip plan={plan.plan!} now={null} />
          <p>{t('{weeks} javë deri te gara, 3 ditë në javë. Nis më {date}.', { weeks: plan.plan!.phases.reduce((sum, p) => sum + p.weeks, 0), date: formatDate(plan.started_on < today ? today : plan.started_on) })}</p>
          {waiting && old ? (
            <ConfirmBox label={t('Një program pret')} no={t('Mbaje atë')} yes={t('Nis planin e garës')} onNo={() => setWaiting(false)} onYes={begin}>
              {t('"{name}" nuk është ruajtur ende. Nëse nis një tjetër, ai humbet.', { name: programName(old) })}
            </ConfirmBox>
          ) : <button type="button" className="button button--accent" onClick={() => (readOwnDraft(userId, null) ? setWaiting(true) : begin())}>{t('Krijo planin e garës')}</button>}
        </div>
      ) : (
        <p className="muted">{!ready ? t('Plani i garës është për nivelin e avancuar, në palestër, dhe kur tri ngritjet të përshtaten.') : t('Për plan duhen së paku {weeks} javë. Tani mbaj peshat që njeh dhe pusho mirë.', { weeks: planWeeks.least })}</p>
      ))}

      <h3>{t('Tentativat')}</h3>
      <div className="attempts" role="table" aria-label={t('Tentativat')}>
        {liftIds.map((lift) => {
          const list = attemptsOf(lift);
          return (
            <div key={lift} role="row">
              <span role="rowheader">{liftNames[lift]}</span>
              {list ? list.map((a, at) => (
                <span role="cell" key={at}>
                  <button type="button" aria-haspopup="dialog" data-result={a.good === undefined ? undefined : a.good ? 'good' : 'miss'} aria-label={`${liftNames[lift]}, ${t('Tentativa {n}', { n: at + 1 })}, ${inKg(a.kg)}${a.good === undefined ? '' : `, ${a.good ? t('E mirë') : t('Dështoi')}`}`} onClick={() => setPicked({ lift, at })}>
                    <b>{formatNumber(a.kg)}</b>{a.good !== undefined && <Icon name={a.good ? 'check' : 'close'} />}
                  </button>
                </span>
              )) : <span role="cell" className="attempts__none muted">{t('Shkruaj maksimumin')}</span>}
            </div>
          );
        })}
      </div>
      <p className="muted">{t('Në kilogramë. E para afër 91% të maksimumit, pastaj rreth 96% dhe 100%.')}</p>
      {best.some((kg) => kg > 0) && <p className="power__total" role="status">{total ? t('Totali i garës: {kg}', { kg: inKg(total) }) : t('Totali vjen kur të kesh nga një ngritje të mirë në secilën.')}</p>}
      <FormError message={error} />
      {left <= 2 && left > 0 && <p>{t('Dy ditët e fundit pusho. Asnjë stërvitje nuk të bën më të fortë tani.')}</p>}
      {left < 0 && <Link className="button button--quiet" to="/progresi/rekordet">{t('Rekordet')}</Link>}

      {picked && chosen && (
        <Sheet title={`${liftNames[picked.lift]}, ${t('Tentativa {n}', { n: picked.at + 1 })}`} onClose={() => setPicked(null)}>
          <Stepper name={t('Pesha')} value={chosen.kg} limits={[PLATE, 600, PLATE]} show={inKg} onChange={(kg) => setAttempt(picked.lift, picked.at, { kg })} />
          <Choice label={t('Si shkoi?')} options={[{ value: 'none', label: t('Ende jo') }, { value: 'good', label: t('E mirë') }, { value: 'miss', label: t('Dështoi') }]} value={chosen.good === undefined ? 'none' : chosen.good ? 'good' : 'miss'} onChange={(value) => setAttempt(picked.lift, picked.at, { good: value === 'none' ? undefined : value === 'good' })} />
          <button type="button" className="button button--accent button--big own__done" onClick={() => setPicked(null)}>{t('Në rregull')}</button>
        </Sheet>
      )}
    </section>
  );
}
