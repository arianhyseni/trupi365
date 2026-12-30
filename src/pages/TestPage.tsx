import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router';
import { updateProfile, type Account } from '../account/data';
import { labelOf, levels, type Profile } from '../account/options';
import { saveTest, useTests } from '../account/tests';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { useUserId } from '../account/useUserId';
import { useWorkouts } from '../account/workouts';
import { Choice } from '../components/Choice';
import { ExerciseFigure } from '../components/ExerciseFigure';
import { exerciseName } from '../components/ExerciseName';
import { Checkbox, FormError, FormPage } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { Rich } from '../components/Rich';
import { SoundSheet } from '../components/SoundSheet';
import { StopSigns } from '../components/StopSigns';
import { Tape } from '../components/Tape';
import { SENIOR_AGE } from '../data/fitnessProgram';
import { CHAIR_SECONDS, PLANK_SECONDS, PULSE_SECONDS, STEP_SECONDS, STEP_SPEED, type PushKind, type PushStart } from '../data/startTest';
import { pushFigures, pushKindOptions, testTexts } from '../data/testSteps';
import { sportLooks } from '../data/sportLooks';
import { Beat, type Sounding } from '../lib/beat';
import { todayIso } from '../lib/date';
import { stageOf } from '../lib/program';
import { keepKit, loadKit, readKit, type Kit } from '../lib/sounds';
import { ageOf, levelParts, levelsOf, outcomeOf, pushStartOf, testChoice, waistOf, type TestChoice, type TestPart, type TestResult, type WaistRisk } from '../lib/startTest';
import { keepTestDraft, readTestDraft } from '../lib/testDraft';
import { formatNumber } from '../lib/text';
import { formatClock } from '../lib/training';
import { useScreenOn } from '../lib/useScreenOn';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';

const FIGURE_HUE = 240;
const nothing = { push_kind: null, push_count: null, chair_count: null, plank_seconds: null, waist_cm: null, pulse: null };

/** The optional test that finds the level of a member at home. */
export function TestPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  const earlier = useTests();
  useSportColor(account?.profile?.sport);
  useRoom('training');
  const problem = error ?? history.error ?? earlier.error;
  if (problem) return <LoadProblem title={t('Testo nivelin tënd')} message={problem} />;
  if (!account || !history.workouts || !earlier.tests) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const { profile, health } = account;
  if (!profile) return <Navigate to="/fillimi" replace />;
  const today = todayIso();
  const { easy } = stageOf(profile, health, { today, workouts: history.workouts });
  const choice = testChoice(profile, health, easy, today);
  if (choice.status !== 'ready') return <NoTest status={choice.status} health={health} />;
  return <Test parts={choice.parts} earlier={earlier.tests} {...{ profile, today }} />;
}

/** Why there is no test now, and what to do. */
function NoTest({ status, health }: { status: Exclude<TestChoice['status'], 'ready'> } & Pick<Account, 'health'>) {
  return (
    <FormPage title={t('Testo nivelin tënd')}>
      {status === 'questions' && <p><Rich text="<b>Na duhen së pari disa përgjigje.</b> Pa to nuk e dimë nëse testi është i sigurt për ty. <a>Hap pyetjet</a>" tags={{ a: <Link to={health ? '/fillimi' : '/profili#shendeti'} /> }} /></p>}
      {status === 'doctor' && <p>{t('Sipas përgjigjeve të tua për shëndetin, testi nuk është për ty tani. Programi yt nuk ka nevojë për të.')}</p>}
      {status === 'later' && <p>{t('Tani je në javët e lehta, që trupi të mësohet me stërvitjen. Testi të pret pas tyre.')}</p>}
      {status === 'pain' && <p><Rich text="Ushtrimet e testit i ngarkojnë pjesët ku ke dhimbje. Kur të kalojë dhimbja, ndrysho përgjigjet dhe provoje. <a>Ndrysho përgjigjet</a>" tags={{ a: <Link to="/profili#shendeti" /> }} /></p>}
      <div className="test__end"><Link className="button button--accent button--big" to="/java-ime">{t('Hap javën time')}</Link></div>
    </FormPage>
  );
}

interface TestProps {
  parts: TestPart[];
  earlier: TestResult[];
  profile: Profile;
  today: string;
}

function Test({ parts, earlier, profile, today }: TestProps) {
  const userId = useUserId();
  const [draft] = useState(() => readTestDraft(userId, today));
  const [result, setResult] = useState<TestResult>(draft?.result ?? { taken_on: today, ...nothing });
  /** Which test, or -1 before the first. */
  const [at, setAt] = useState(draft && draft.at < parts.length ? draft.at : -1);
  const [saved, setSaved] = useState(false);
  // The day the test was opened, also after midnight.
  const outcome = outcomeOf(result, profile, ageOf(profile.birth_year!, result.taken_on));
  const start = pushStartOf(result);
  const save = useSubmit(async () => {
    await saveTest(result);
    const changes = { ...(outcome.level !== profile.level && { level: outcome.level }), ...(start && start !== profile.push_start && { push_start: start }) };
    if (Object.keys(changes).length) await updateProfile(userId, changes);
    keepTestDraft(userId, null);
    setSaved(true);
  });
  const go = (next: number, now = result) => {
    setResult(now);
    setAt(next);
    keepTestDraft(userId, next < 0 ? null : { result: now, at: Math.min(next, parts.length - 1) });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  if (at < 0) return <Intro first={earlier.length === 0} senior={ageOf(profile.birth_year!, today) >= SENIOR_AGE} parts={parts} onStart={() => go(0)} />;
  if (at < parts.length) {
    return (
      <Step
        key={parts[at]} part={parts[at]} number={at + 1} count={parts.length} profile={profile} saved={result}
        senior={ageOf(profile.birth_year!, today) >= SENIOR_AGE}
        onDone={(values) => go(at + 1, { ...result, ...values })} onBack={() => go(at - 1)}
      />
    );
  }
  const done = Object.entries(result).some(([name, value]) => name !== 'taken_on' && value !== null);
  if (!done) {
    return (
      <FormPage title={t('Testo nivelin tënd')}>
        <p>{t('I kalove të gjitha testet, prandaj nuk ruajtëm asgjë.')}</p>
        <div className="test__end"><button type="button" className="button button--accent button--big" onClick={() => go(-1)}>{t('Nga fillimi')}</button></div>
        <p><Link className="button button--quiet button--small" to="/java-ime">{t('Hap javën time')}</Link></p>
      </FormPage>
    );
  }
  if (!saved) {
    return (
      <FormPage title={t('Rezultati yt')}>
        <Results result={result} profile={profile} age={ageOf(profile.birth_year!, result.taken_on)} />
        <div className="test__end">
          <button type="button" className="button button--accent button--big" disabled={save.busy} onClick={() => save.submit()}>{save.busy ? t('Po ruhet…') : t('Ruaje rezultatin')}</button>
          <FormError message={save.error} />
          <button type="button" className="button button--quiet" onClick={() => go(parts.length - 1)}>{t('Prapa')}</button>
        </div>
      </FormPage>
    );
  }
  return <Done {...{ result, profile, outcome, start }} last={earlier.find((test) => test.pulse !== null && test.taken_on < result.taken_on)?.pulse ?? null} />;
}

function Intro({ first, senior, parts, onStart }: { first: boolean; senior: boolean; parts: TestPart[]; onStart: () => void }) {
  return (
    <FormPage title={t('Testo nivelin tënd')}>
      <p className="lead">{t('Me disa ushtrime të thjeshta, programi yt bëhet më i saktë. Testi nuk është i detyrueshëm dhe mund ta kalosh çdo pjesë.')}</p>
      <form className="form" onSubmit={(event) => { event.preventDefault(); onStart(); }}>
        <ul className="dots">
          <li>{t('Mos e bëj testin nëse nuk ndihesh mirë ose ke dhimbje.')}</li>
          <li>{t('Ngrohu 5 minuta: ec në vend, rrotullo krahët, rrotullo trupin lehtë majtas e djathtas dhe bëj 5 deri në 8 gjysmë-ulje të ngadalta.')}</li>
          <li>{t('Pusho 1 deri në 2 minuta pas çdo testi.')}</li>
          {parts.includes('chair') && <li>{senior ? t('Të duhet një karrige e fortë dhe dikush afër teje.') : t('Të duhet një karrige e fortë dhe pak vend në dysheme.')}</li>}
          <li>{t('Ndalo menjëherë nëse ke dhimbje në gjoks ose në nyja, marramendje, të përziera ose vështirësi në frymëmarrje. Nëse nuk të kalon shpejt, kërko ndihmë mjekësore.')}</li>
        </ul>
        {first && <Checkbox required><Rich text="Pajtohem që Trupi365 t'i ruajë rezultatet e testit, edhe belin dhe pulsin nëse i shënoj, dhe t'i përdorë për programin tim. <a>Si ruhen të dhënat</a>" tags={{ a: <Link to="/privatesia" target="_blank" /> }} /></Checkbox>}
        <button className="button button--accent button--big">{t('U ngroha, fillo')}</button>
      </form>
      <p><Link className="button button--quiet button--small" to="/java-ime">{t('Jo tani')}</Link></p>
    </FormPage>
  );
}

/** Seconds to get into place after the tap. */
const READY = 5;
interface Phase extends Sounding { name: string }
const ready: Phase = { name: t('Bëhu gati'), seconds: READY, countdown: true };
/** So that the last signal is heard. */
const ending: Phase = { name: t('Ndalo'), seconds: 0.6 };
const clocks: Partial<Record<TestPart, Phase[]>> = {
  chair: [ready, { name: t('Ngrihu dhe ulu'), seconds: CHAIR_SECONDS, countdown: true }, ending],
  plank: [ready, { name: t('Mbaje'), seconds: PLANK_SECONDS, countdown: true }, ending],
  step: [ready, { name: t('Lart, lart, poshtë, poshtë'), seconds: STEP_SECONDS, speed: STEP_SPEED }, { name: t('Ulu dhe numëro pulsin'), seconds: PULSE_SECONDS, countdown: true }, ending],
};
/** After a longer gap the device slept, and the time can't be trusted. */
const LONGEST_TICK = 5;

/** Runs through the phases with their sounds. `elapsed` is null while it stands. */
function useTestClock(phases: Phase[], kit: Kit, onEnd: (elapsed: number) => void) {
  const [elapsed, setElapsed] = useState<number | null>(null);
  const beat = useRef<Beat>(null);
  const ended = useRef(onEnd);
  useEffect(() => { ended.current = onEnd; });
  const running = elapsed !== null;
  const total = phases.reduce((sum, p) => sum + p.seconds, 0);
  useEffect(() => {
    if (!running) return;
    const player = (beat.current ??= new Beat());
    void player.start(0, kit);
    const began = performance.now();
    let last = began;
    const timer = setInterval(() => {
      const now = performance.now();
      const slept = now - last > LONGEST_TICK * 1000;
      last = now;
      const seconds = (now - began) / 1000;
      if (slept) return setElapsed(null);
      if (seconds < total) {
        player.plan(phases, seconds);
        return setElapsed(seconds);
      }
      setElapsed(null);
      ended.current(total);
    }, 40);
    return () => { clearInterval(timer); player.stop(); };
  }, [running, phases, total, kit]);
  // Ready before the member starts, so the first sound is not missed.
  useEffect(() => { if (phases.length) loadKit(kit).catch(() => {}); }, [phases, kit]);
  useEffect(() => () => { beat.current?.close(); beat.current = null; }, []);
  useScreenOn(running);
  const start = useCallback(() => setElapsed(0), []);
  const stop = useCallback(() => setElapsed(null), []);
  return { elapsed, start, stop };
}

function phaseAt(phases: Phase[], elapsed: number): { index: number; inside: number } {
  let start = 0;
  for (let index = 0; index < phases.length; index++) {
    if (elapsed < start + phases[index].seconds) return { index, inside: elapsed - start };
    start += phases[index].seconds;
  }
  return { index: phases.length - 1, inside: 0 };
}

const NO_CLOCK: Phase[] = [];

interface StepProps {
  part: TestPart;
  number: number;
  count: number;
  profile: Profile;
  senior: boolean;
  saved: TestResult;
  onDone: (values: Partial<TestResult>) => void;
  onBack: () => void;
}

const fields = { chair: 'chair_count', plank: 'plank_seconds', waist: 'waist_cm', step: 'pulse', push: 'push_count' } as const;

/** One test: what to do, the clock, and the number to write down. */
function Step({ part, number, count, profile, senior, saved, onDone, onBack }: StepProps) {
  const { title, extra, figure, steps, label, unit, scale } = testTexts[part];
  const phases = clocks[part] ?? NO_CLOCK;
  const before = saved[fields[part]];
  const [kind, setKind] = useState<PushKind>(saved.push_kind ?? (profile.sex === 'f' ? 'knee' : 'full'));
  const [text, setText] = useState(before === null ? '' : formatNumber(before));
  const [timed, setTimed] = useState(phases.length === 0 || before !== null);
  const [wrong, setWrong] = useState(false);
  const end = (seconds: number) => {
    setTimed(true);
    setWrong(false);
    if (part === 'plank') setText(String(Math.min(PLANK_SECONDS, Math.max(0, Math.floor(seconds - READY)))));
  };
  const [sound, setSound] = useState(readKit);
  const [choosing, setChoosing] = useState(false);
  const clock = useTestClock(phases, sound, end);

  const typed = (part === 'waist' ? /^\d+([.,]\d)?$/ : /^\d+$/).test(text.trim()) ? Number(text.replace(',', '.')) : NaN;
  const value = typed >= scale.min && typed <= scale.max ? typed : null;
  const next = () => {
    if (value === null) return setWrong(true);
    onDone(part === 'push' ? { push_kind: kind, push_count: value } : { [fields[part]]: value });
  };
  const skip = () => onDone(part === 'push' ? { push_kind: null, push_count: null } : { [fields[part]]: null });

  const now = clock.elapsed === null ? null : phaseAt(phases, clock.elapsed);
  const phase = now && phases[now.index];
  // While the member sits and counts the pulse, the figure does not go on.
  const sitting = part === 'step' && now !== null && now.index > 1;
  const shown = sitting ? undefined : part === 'push' ? pushFigures[kind] : figure;
  // The plank counts up, everything else down.
  const counting = part === 'plank' && now?.index === 1;
  return (
    <section className="training lesson test gutter">
      <title>{`${title}, Trupi365`}</title>
      <div className="training__top">
        <div className="lesson__line"><span>{extra ? t('Shtesë, nëse do') : t('Testo nivelin tënd')}</span><span>{t('{n} nga {count}', { n: number, count })}</span></div>
        <div className="lesson__bar" aria-hidden="true"><i style={{ scale: `${number / count} 1` }} /></div>
      </div>
      <div className={shown ? 'training__columns' : 'training__columns lesson--text'}>
        {shown && <ExerciseFigure key={shown} id={shown} name={title} sex={profile.sex} hue={profile.sport ? sportLooks[profile.sport].hue : FIGURE_HUE} />}
        <div className="training__work">
          <h1 className="test__title">{title}</h1>
          {phase ? (
            <div className="test__clock">
              <p aria-live="assertive">{phase.name}</p>
              <p className="test__time" role="timer">{phase === ending ? formatClock(0) : formatClock(counting ? Math.floor(now.inside) : Math.ceil(phase.seconds - now.inside))}</p>
              {part === 'step' && now.index === 1 && <div className="lesson__beats test__beats" aria-hidden="true">{[t('lart'), t('lart'), t('poshtë'), t('poshtë')].map((word, i) => <i key={i} className={Math.floor((now.inside * STEP_SPEED) / 60) % 4 === i ? 'is-now' : undefined}>{word}</i>)}</div>}
            </div>
          ) : (
            <>
              {part === 'push' && <Choice label={t('Lloji i pompave')} hideLabel options={pushKindOptions} value={kind} onChange={setKind} />}
              {/* After the clock only the number is left to write down. */}
              {(!timed || !phases.length) && <ol className="test__steps">{steps.map((step) => <li key={step}>{step}</li>)}</ol>}
              {part === 'chair' && senior && <p className="muted">{t('Bëje kur ke dikë afër.')}</p>}
              {timed && (
                <>
                  <h2 className="test__label">{label}</h2>
                  <Tape {...{ scale, text, value, unit, label, wrong }} format={formatNumber} inputMode={part === 'waist' ? 'decimal' : 'numeric'} onChange={(next) => { setText(next); setWrong(false); }} />
                  {part === 'chair' && <p className="muted">{t('Numëroje edhe të fundit, nëse ishe mbi gjysmën. Nëse të duhen duart, shëno 0.')}</p>}
                  <div role="alert">{wrong && <p className="form-error">{t('Shëno numrin, ose kaloje këtë test.')}</p>}</div>
                </>
              )}
            </>
          )}
          <div className="training__buttons">
            {phase
              ? <button type="button" className="button button--accent button--big" onClick={() => { if (part === 'plank' && now.index > 0) end(clock.elapsed!); clock.stop(); }}>{t('Ndale orën')}</button>
              : timed
                ? <button type="button" className="button button--accent button--big" onClick={next}>{t('Vazhdo')}</button>
                : <button type="button" className="button button--accent button--big" onClick={clock.start}>{t('Nise orën')}</button>}
            {!phase && (
              <div className="form__buttons">
                <button type="button" className="button button--quiet" onClick={onBack}>{t('Prapa')}</button>
                {timed && phases.length > 0 && <button type="button" className="button button--quiet" onClick={clock.start}>{t('Edhe një herë')}</button>}
                <button type="button" className="button button--quiet" onClick={skip}>{t('Kaloje')}</button>
                {phases.length > 0 && <button type="button" className="button button--quiet" onClick={() => setChoosing(true)}>{t('Zëri')}</button>}
              </div>
            )}
          </div>
          {part !== 'waist' && <StopSigns />}
        </div>
      </div>
      {choosing && <SoundSheet value={sound} onChange={(kit) => { setSound(kit); keepKit(kit); }} onClose={() => setChoosing(false)} />}
    </section>
  );
}

/** What was done, with the level of each test. */
function Results({ result, profile, age }: { result: TestResult; profile: Profile; age: number }) {
  const { push_kind, push_count, chair_count, plank_seconds, waist_cm, pulse } = result;
  const byTest = age < SENIOR_AGE ? levelsOf(result, profile.sex, age) : {};
  const rows: { part: TestPart; name: string; value: string }[] = [
    ...(push_kind && push_count !== null ? [{ part: 'push' as const, name: exerciseName(pushFigures[push_kind], testTexts.push.title), value: String(push_count) }] : []),
    ...(chair_count !== null ? [{ part: 'chair' as const, name: testTexts.chair.title, value: String(chair_count) }] : []),
    ...(plank_seconds !== null ? [{ part: 'plank' as const, name: testTexts.plank.title, value: `${plank_seconds} s` }] : []),
    ...(waist_cm !== null ? [{ part: 'waist' as const, name: testTexts.waist.title, value: `${formatNumber(waist_cm)} cm` }] : []),
    ...(pulse !== null ? [{ part: 'step' as const, name: t('Pulsi pas shkallës'), value: String(pulse) }] : []),
  ];
  return (
    <ul className="day-list test__results">
      {rows.map(({ part, name, value }) => {
        const level = byTest[part as (typeof levelParts)[number]];
        return <li key={part}><span>{name}{level && <small>{labelOf(levels, level)}</small>}</span><b>{value}</b></li>;
      })}
    </ul>
  );
}

const startTexts: Record<PushStart, string> = {
  wall: t('Pompat i nis në mur. Kur të bëhen të lehta, programi të kalon te ato në gjunjë.'),
  knee: t('Pompat i nis në gjunjë. Kur të bëhen të lehta, programi të kalon te ato të plota.'),
  full: t('Pompat i nis të plota.'),
};
const waistTexts: Record<WaistRisk, (ratio: string) => string> = {
  good: () => t('Beli yt është më pak se gjysma e gjatësisë. Kështu është mirë për shëndetin.'),
  raised: (ratio) => t('Beli yt është {ratio} e gjatësisë. Nga 0,5 e lart rreziku për shëndetin rritet. Synimi është nën gjysmën e gjatësisë.', { ratio }),
  high: (ratio) => t('Beli yt është {ratio} e gjatësisë. Nga 0,6 e lart rreziku për shëndetin është i lartë. Fol me mjekun për të.', { ratio }),
};

function Done({ result, profile, outcome, start, last }: { result: TestResult; profile: Profile; outcome: ReturnType<typeof outcomeOf>; start: PushStart | null; last: number | null }) {
  const userId = useUserId();
  const [raised, setRaised] = useState(false);
  const up = useSubmit(async () => {
    await updateProfile(userId, { level: outcome.offer! });
    setRaised(true);
  });
  const level = raised ? outcome.offer! : outcome.level;
  const waist = waistOf(result.waist_cm, profile);
  return (
    <FormPage title={t('Bravo, e bëre testin')}>
      <div className="tip test__level">
        <small>{t('Niveli i programit tënd')}</small>
        <h2>{labelOf(levels, level)}</h2>
        <p>{raised ? t('Programi yt tani është në nivelin e ri.')
          : outcome.level !== profile.level ? t('E ulëm nivelin, që ushtrimet të të përshtaten më mirë. Mund ta ndryshosh te "Profili im".')
          : outcome.offer ? t('Testi tregon se mund të bësh më shumë.')
          : t('Niveli mbetet siç e zgjodhe.')}</p>
        {outcome.offer && !raised && <button type="button" className="button button--accent" disabled={up.busy} onClick={() => up.submit()}>{t('Kalo në nivelin {level}', { level: labelOf(levels, outcome.offer) })}</button>}
        <FormError message={up.error} />
        {outcome.level !== profile.level && !raised && <p><Link className="button button--quiet button--small" to="/profili#pervoja">{t('Hap "Profili im"')}</Link></p>}
      </div>
      <Results result={result} profile={profile} age={ageOf(profile.birth_year!, result.taken_on)} />
      {start && <p>{startTexts[start]}</p>}
      {waist && <p>{waistTexts[waist.risk](formatNumber(waist.ratio))}</p>}
      {result.waist_cm !== null && profile.height_cm === null && <p>{t('Shkruaje gjatësinë te "Profili im", që ta krahasojmë me belin.')}</p>}
      {result.pulse !== null && <p>{last === null ? t('Pulsin e krahasojmë herën tjetër. Sa më i ulët, aq më mirë është përshtatur zemra.') : t('Herën e kaluar pulsi ishte {last}. Sa më i ulët, aq më mirë.', { last })}</p>}
      <p className="muted">{t('Pas 4 javësh mund ta bësh përsëri. Rezultatet i gjen te "Progresi".')}</p>
      <div className="test__end"><Link className="button button--accent button--big" to="/java-ime">{t('Hap javën time')}</Link></div>
    </FormPage>
  );
}
