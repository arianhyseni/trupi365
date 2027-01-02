import { useState } from 'react';
import { Navigate } from 'react-router';
import type { Profile, SavedHealth } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { saveWorkout, useWorkouts, workoutsChanged } from '../account/workouts';
import medal from '../assets/objects/medal.webp';
import { AskFirst, CautionList } from '../components/Before';
import { Choice } from '../components/Choice';
import { FormError } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { More } from '../components/More';
import { Poster } from '../components/Poster';
import { Rich } from '../components/Rich';
import { Sheet } from '../components/Sheet';
import { StopSigns } from '../components/StopSigns';
import { Tape } from '../components/Tape';
import { SWIM_PLAN } from '../data/activities';
import { pages } from '../data/pages';
import { nameToSave } from '../data/plans';
import { sportLooks } from '../data/sportLooks';
import { t } from '../i18n';
import { cautionsFor, mustAsk } from '../lib/cautions';
import { todayIso } from '../lib/date';
import type { Training } from '../lib/progress';
import { ENTRY_SECONDS, LAST_SWIM, SWIMS_A_WEEK, amountOf, howOf, lastSwim, longestSwim, nextSwim, piecesOf, swimMeters, swimMinutes, swimPlace, swimPlanName, swimStep, swimWeeks } from '../lib/swimPlan';
import { toast } from '../lib/toast';
import { useSportColor } from '../lib/useSportColor';

const LONGEST = 120;
const swims = Array.from({ length: SWIMS_A_WEEK }, (_, i) => ({ value: i + 1, label: t('Seanca {swim}', { swim: i + 1 }) }));

interface Swimmer { profile: Profile; health: SavedHealth | null; training: Training }

/** Six weeks in the pool. A phone stays out of the water, so nothing is led by a clock: the member reads the swim, and marks it afterwards. */
export function SwimmingPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  useSportColor(account?.profile?.sport);
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={t('Noti')} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (!account.profile) return <Navigate to="/java-ime" replace />;
  const last = lastSwim(history.workouts);
  return <Weeks key={last} last={last} swimmer={{ profile: account.profile, health: account.health, training: { today: todayIso(), workouts: history.workouts } }} />;
}

function Weeks({ last, swimmer }: { last: number; swimmer: Swimmer }) {
  const next = nextSwim(last);
  const [step, setStep] = useState(next);
  const { week, swim } = swimPlace(step);
  const timed = piecesOf(step).some((p) => p.kind === 'long');
  const length = { meters: swimMeters(step), minutes: swimMinutes(step) };
  return (
    <section className="running">
      <title>{t('Noti, Trupi365')}</title>
      <Poster title={t('18 minuta not pa ndalur')} image={sportLooks.swimming.alone} size={[170, 340]} out={[0, 0]} back={pages.activities}>
        <p>{t('6 javë, 3 seanca në javë në pishinë.')}</p>
      </Poster>
      <div className="week-part running__grid">
        <div className="running__run">
          <h2 aria-live="polite">{t('Java {week}, seanca {swim}', { week, swim })}</h2>
          <Choice label={t('Seancat e javës')} hideLabel options={swims} value={swim} onChange={(chosen) => setStep(swimStep(week, chosen))} />
          <ol className="swim-pieces">
            {piecesOf(step).map((piece, i) => (
              <li key={i} data-kind={piece.kind}>
                <b>{amountOf(piece)}</b>
                <span>{howOf(piece)}{'rest' in piece && piece.rest > 0 && <small>{t('Pusho {seconds} sekonda pas çdo {meters} m.', { seconds: piece.rest, meters: piece.meters })}</small>}</span>
              </li>
            ))}
          </ol>
          <p className="muted">{timed ? t('Rreth {minutes} minuta', length) : t('{meters} m, rreth {minutes} minuta', length)}</p>
          {last === LAST_SWIM && <p className="running__wait"><b>{t('E mbarove programin. Bravo!')}</b> {t('Mund ta bësh përsëri çdo seancë.')}</p>}
          <Finish key={step} step={step} next={next} swimmer={swimmer} />
        </div>
        <div className="running__weeks">
          <h2>{t('6 javët')}</h2>
          <p className="muted">{t('Numri tregon sa noton pa ndalur në seancën e tretë.')}</p>
          <ol>
            {swimWeeks.map((_, i) => {
              const number = i + 1;
              const done = Math.max(0, Math.min(SWIMS_A_WEEK, last - i * SWIMS_A_WEEK));
              return (
                <li key={number}>
                  <button type="button" aria-pressed={number === week} data-done={done === SWIMS_A_WEEK} onClick={() => setStep(number === swimPlace(next).week ? next : swimStep(number, 1))}>
                    <small>{t('Java {week}', { week: number })}</small>
                    <b>{longestSwim(number)}<span>{'\u00a0'}min</span></b>
                    <span className="running__dots" role="img" aria-label={t('{done} nga {all} seanca', { done, all: SWIMS_A_WEEK })}>{swims.map(({ value }) => <i key={value} data-on={value <= done} />)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="running__help">
          <p className="running__wait"><Rich text="<b>Noto vetëm në pishinë me roje uji.</b> Nëse ende nuk noton 100 m pa ndalur, mëso së pari me një instruktor." /></p>
          <div className="folds folds--cards">
            <More title={t('A është për mua?')}><p>{t('Po, nëse noton 100 m pa ndalur në rreth {minutes} minuta e {seconds} sekonda. Nëse je më i shpejtë, nis nga një javë më e vonshme.', { minutes: Math.floor(ENTRY_SECONDS / 60), seconds: ENTRY_SECONDS % 60 })}</p></More>
            <More title={t('Cilin stil të zgjedh?')}><p>{t('Kroll, ose stilin që e di më mirë. Mund ta ndërrosh kur lodhesh.')}</p></More>
            <More title={t('Në cilat ditë?')}><p>{t('Lëre një ditë mes dy seancave. Atë ditë bëj zgjatje ose stërvitjen tënde.')}</p></More>
            <More title={t('Java ishte e rëndë?')}><p>{t('Bëje përsëri. Zgjidh një javë që e ke bërë dhe vazhdo prej saj. Askush nuk e mat kohën.')}</p></More>
            <More title={t('Çfarë më duhet?')}><p>{t('Syze noti dhe dërrasë noti. Lexoje seancën para se të futesh, sepse telefoni mbetet jashtë ujit.')}</p></More>
          </div>
          <StopSigns />
        </div>
      </div>
    </section>
  );
}

/** What speaks against swimming today, and the button for after the swim. */
function Finish({ step, next, swimmer: { profile, health, training } }: { step: number; next: number; swimmer: Swimmer }) {
  const [marking, setMarking] = useState(false);
  const reason = mustAsk(health);
  if (reason) return <AskFirst reason={reason} />;
  const cautions = cautionsFor('swim', profile, health, training);
  return (
    <>
      {cautions.length > 0 && <CautionList cautions={cautions} />}
      {step > next && <p>{t('Kjo seancë vjen pas disa të tjerave. Nëse është e rëndë, kthehu te java {week}.', { week: swimPlace(next).week })}</p>}
      <div className="start">
        <button type="button" className="button button--accent button--big" onClick={() => setMarking(true)}>{t('E mbarova seancën')}</button>
        <p className="muted">{t('Shtype pas notit, dhe ruhet te kalendari.')}</p>
      </div>
      {marking && <SaveSwim step={step} onClose={() => setMarking(false)} />}
    </>
  );
}

/** Asks for the minutes in the water and saves the swim. */
function SaveSwim({ step, onClose }: { step: number; onClose: () => void }) {
  const [id] = useState(() => crypto.randomUUID());
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState(false);
  const typed = /^\d{1,3}$/.test(text.trim()) ? Number(text) : 0;
  const minutes = typed > 0 && typed <= LONGEST ? typed : null;
  const save = useSubmit(async () => {
    if (minutes === null) return;
    const name = swimPlanName();
    await saveWorkout({ id, name: nameToSave(name), performed_on: todayIso(), minutes, exercises: [{ id: SWIM_PLAN, name, kind: 'clock', perSide: false, step, sets: [{ seconds: minutes * 60 }] }] });
    onClose();
    // The page stays open, so it has to read the workouts again.
    workoutsChanged();
    toast(step === LAST_SWIM
      ? { look: 'win', image: medal, title: t('Bravo, 18 minuta pa ndalur!'), text: t('E mbarove programin e notit.') }
      : { look: 'saved', title: t('U ruajt'), text: t('Nesër pusho nga noti. Pastaj vjen java {week}, seanca {swim}.', swimPlace(step + 1)) });
    window.scrollTo(0, 0);
  });
  return (
    <Sheet title={t('Sa minuta ishe në ujë?')} keepOpen onClose={onClose}>
      <div className="running__sheet">
        <div className="weigh"><Tape scale={{ step: 1, min: 1, max: LONGEST, long: 5, start: swimMinutes(step) }} text={text} value={minutes} unit={t('min')} label={t('Minuta')} format={String} inputMode="numeric" wrong={wrong} onChange={(now) => { setText(now); setWrong(false); }} /></div>
        <button type="button" className="button button--accent button--big" disabled={save.busy} onClick={() => { setWrong(minutes === null); if (minutes !== null) save.submit(); }}>{save.busy ? t('Po ruhet…') : t('Ruaj')}</button>
        <FormError message={wrong ? t('Rrëshqit te minutat e tua.') : save.error} />
      </div>
    </Sheet>
  );
}
