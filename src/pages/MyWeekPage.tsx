import { useReducer, useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import plate from '../assets/bar/plate.webp';
import mat from '../assets/sports/other-alone.webp';
import program from '../assets/objects/program.webp';
import stopwatch from '../assets/objects/stopwatch.webp';
import suitcase from '../assets/objects/suitcase.webp';
import { sportLooks } from '../data/sportLooks';
import { confirmDoctorAgreed, type Account } from '../account/data';
import { HEALTH_VERSION, hasFitnessProgram, labelOf, soreAreas, sports, type Profile, type SavedHealth } from '../account/options';
import { useWorkouts } from '../account/workouts';
import { useAccount } from '../account/useAccount';
import type { GuideProps } from '../components/Guide';
import { FirstDayOffer } from '../components/FirstDayOffer';
import { FreeWorkoutPic, StartButton } from '../components/StartButton';
import { TestOffer } from '../components/TestOffer';
import { useSubmit } from '../account/useSubmit';
import { Announcement } from '../components/Announcement';
import { ChangeDays } from '../components/ChangeDays';
import { ChangeSplit } from '../components/ChangeSplit';
import { Choice } from '../components/Choice';
import { ClassLink } from '../components/ClassLink';
import { ClassPlan } from '../components/ClassPlan';
import { FunctionalPlan } from '../components/FunctionalPlan';
import { HiitPlan } from '../components/HiitPlan';
import { Checkbox, FormError } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { MessagesPad } from '../components/MessagesPad';
import { padIcons } from '../components/Pad';
import { PlanNow } from '../components/PlanNow';
import { PicLink } from '../components/Pic';
import { Poster } from '../components/Poster';
import { restChoices } from '../components/RestDay';
import { WalkDay } from '../components/WalkPace';
import { RunOffer } from '../components/RunOffer';
import { SleepPad } from '../components/SleepPad';
import { WeekView } from '../components/WeekView';
import { EASY_WEEKS } from '../lib/progress';
import { buildAerobicsProgram, walkingAdvice, weeklyMinutes } from '../lib/aerobics';
import { buildFunctionalProgram } from '../lib/functional';
import { buildHiitProgram } from '../lib/hiit';
import { buildFitnessProgram, cardioAdvice, splitChoices, stageOf, type Program } from '../lib/program';
import { hiitEffort, strengthEffort } from '../lib/effort';
import { useSportColor } from '../lib/useSportColor';
import { AEROBICS_EFFORT, SENIOR_AEROBICS } from '../data/aerobicsProgram';
import { splitOf } from '../data/splits';
import { todayIso } from '../lib/date';
import { aerobicsWeek, fitnessWeek, functionalWeek, hiitWeek, isHiit, mayTrain, sampleWeek, type WeekWorkout } from '../lib/week';
import { ownWeek, programName, type OwnProgram } from '../lib/ownProgram';
import { withEdits } from '../lib/programEdits';
import { trainingDaysOf } from '../lib/trainingDays';
import { t } from '../i18n';
import { Rich } from '../components/Rich';

export function MyWeekPage() {
  const { account, error, reload } = useAccount({ remembered: true });
  useSportColor(account?.profile?.sport);
  // The answers to the message at the top change the week, and only this device knows them.
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  // The sport chosen on the first page, on its way to the questions.
  const { state } = useLocation();
  if (error) return <LoadProblem title={t('Java ime')} message={error} />;
  if (!account) return <p className="page-status" role="status">{t('Po hapet…')}</p>;

  const { profile, health, own, programs, lastTest } = account;
  if (!profile) return <Navigate to="/fillimi" replace state={state} />;

  // Someone who has to ask a doctor first sees that, not a program of their own.
  const mayHaveOwn = mayTrain(health);
  const settings = (
    <>
      {mayHaveOwn && <PicLink colors="own" image={program} size={240} label={t('Programi')} title={own ? programName(own) : 'Trupi365'} to="/programi-im" />}
      <PicLink colors="week" image={sportLooks[profile.sport ?? 'fitness'].alone} size={230} label={t('Sporti')} title={profile.sport ? labelOf(sports, profile.sport) : t('Zgjidh një sport.')} to="/profili#sporti" />
    </>
  );
  /** For members without a program of their own, also a way to it that needs no search. */
  const make = mayHaveOwn && !programs.length && (
    <Link className="button button--quiet make-own" to="/programi-im"><svg viewBox="0 0 48 48" aria-hidden="true"><path d={padIcons.plus} /></svg>{t('Krijo programin tim')}</Link>
  );
  const week = { ...account, profile, lastTest, reload, settings, make, guide: { profile, health, own: own && mayHaveOwn ? own : null, lastTest, reload, onChange: refresh } };

  return (
    <>
      <title>{t('Java ime, Trupi365')}</title>
      <Announcement />
      {!profile.sport && <Notice><p><Rich text="<b>Nuk ke zgjedhur ende sport.</b> <a>Zgjidh sportin</a>" tags={{ a: <Link to="/fillimi" state={state} /> }} /></p></Notice>}
      {own && mayHaveOwn ? <MadeWeek {...week} own={own} /> : hasFitnessProgram(profile.sport) ? <FitnessWeek {...week} /> : profile.sport === 'aerobics' ? <AerobicsWeek {...week} /> : profile.sport === 'hiit' ? <HiitWeek {...week} /> : profile.sport === 'crossfit' ? <FunctionalWeek {...week} /> : <SampleWeek {...week} />}
    </>
  );
}

/** The way back to the step where the member changes the exercises of the site's program. */
const ChangeExercises = () => <PicLink colors="own" image={plate} size={170} label={t('Ushtrimet')} title={t('Ndërro ose shto')} to="/fillimi/programi" state={{ step: 'change' }} />;

const titleOf = (profile: Profile) => t('Java jote, {first_name}', { first_name: profile.first_name });

/** Sleep and a new answer from us belong to every week. The way for days away from the usual place, or with little time, needs a program. */
const DayPads = ({ travel, run, careful = false }: { travel?: boolean; run?: ReactNode; /** Someone who has to ask a doctor first can't start a workout here. */ careful?: boolean }) => (
  <>
    {!careful && <FreeWorkoutPic />}
    <PicLink colors="calendar" image={mat} size={200} label={t('Shëno')} title={t('Ecje, vrapim ose tjetër')} to="/kalendari/aktivitet" />
    {run}
    <PicLink colors="activities" image={sportLooks.crossfit.alone} size={190} label={t('Aktivitetet')} title={t('Provo diçka tjetër')} to="/aktivitetet" />
    <SleepPad />
    {travel && <PicLink colors="travel" image={suitcase} size={220} label={t('Pak kohë')} title={t('Udhëtoj ose kam pak kohë')} to="/udhetim" />}
    <MessagesPad />
  </>
);

function SampleWeek({ profile, health, reload, settings, make }: OwnWeek) {
  const { workouts: trained } = useWorkouts({ remembered: true });
  const areas = soreNames(health);
  return (
    <>
      {!health && <NoHealthAnswers />}
      {(health?.needs_doctor || areas) && (
        <Notice>
          {health?.needs_doctor && <><DoctorFirst /><ChangeAnswers /></>}
          {areas && <p><Rich text={'<b>Ke shënuar dhimbje: {areas}.</b> Java nuk përshtatet ende vetvetiu, prandaj lëri ushtrimet që të shkaktojnë dhimbje.'} values={{ areas }} /></p>}
        </Notice>
      )}
      <WeekView
        title={titleOf(profile)} from={profile.program_from} sex={profile.sex} days={trainingDaysOf(profile)} workouts={sampleWeek(profile.place, profile.days_per_week)} trained={trained ?? undefined}
        start={mayTrain(health) ? (workout) => <StartButton workout={{ ...workout, plans: workout.exercises.map((e) => e.plan) }} /> : undefined}
        pads={<DayPads careful={!mayTrain(health)} run={<RunOffer {...{ profile, health }} workouts={trained ?? undefined} />} />} make={make} settings={<><ChangeDays profile={profile} reload={reload} />{settings}</>}
      />
    </>
  );
}

/** A training day without a workout. */
const isWalk = (workout: WeekWorkout) => workout.exercises.length === 0;

interface OwnWeek extends Account {
  profile: Profile;
  reload: () => Promise<void>;
  /** The choice of the program and the sport, which every week has. */
  settings: ReactNode;
  /** The way to a program of their own, for members without one. */
  make: ReactNode;
  guide: GuideProps;
}

function AerobicsWeek({ profile, health, lastTest, reload, settings, make, guide }: OwnWeek) {
  const history = useWorkouts({ remembered: true });
  const [type, setType] = useState<'low' | 'hi-lo'>(profile.jumps ? 'hi-lo' : 'low');
  if (history.error) return <LoadProblem title={t('Java ime')} message={history.error} />;
  if (!history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const program = buildAerobicsProgram(profile, health, { today: todayIso(), workouts: history.workouts });
  if (program.status !== 'ready') return <WithoutProgram profile={profile} settings={settings} status={program.status} health={health} />;
  const { stage, hiLo } = program;
  const lesson = (type === 'hi-lo' && hiLo) || program.class;
  const days = profile.days_per_week;
  const rest = restChoices(profile, health, history.workouts);
  return (
    <>
      <ProgramNotices profile={profile} health={health} />
      <WeekView
        sex={profile.sex} days={trainingDaysOf(profile)} workouts={aerobicsWeek(lesson, days)}
        advice={stage.senior ? SENIOR_AEROBICS : AEROBICS_EFFORT} cardio={stage.afterBirth ? cardioAdvice(stage, profile) : walkingAdvice(lesson, days)} rest={rest}
        start={(workout) => !isWalk(workout) && (
          <ClassLink to={`/ora-e-aerobise${lesson.hiLo ? '?lloji=hi-lo' : ''}`} />
        )}
        details={(workout) => (isWalk(workout)
          ? <WalkDay minutes={lesson.minutes} />
          : <ClassPlan lesson={lesson} floor={workout.exercises.filter((e) => e.sets > 0)} />)}
        summary={<WeekSummary minutes={weeklyMinutes(lesson, days)} advice={stage.afterBirth ? cardioAdvice(stage, profile) : walkingAdvice(lesson, days)} />}
        title={titleOf(profile)} guide={guide} from={profile.program_from} trained={history.workouts} pads={<DayPads travel run={<RunOffer {...{ profile, health }} workouts={history.workouts} />} />} make={make} offer={<TestOffer {...{ profile, health, lastTest }} workouts={history.workouts} />} settings={<><ChangeDays profile={profile} reload={reload} />{lesson.floor.length > 0 && <ChangeExercises />}{settings}</>}
        notes={<>
          {stage.easy && <p>{t('Java {week} nga {weeks} të lehta, për ta mësuar trupin me stërvitjen.', { week: stage.week, weeks: EASY_WEEKS })}</p>}
          {health?.needs_doctor && <p>{t('Ke konfirmuar se mjeku është pajtuar. Programi yt fillon në nivelin fillestar.')}</p>}
          {(profile.goal === 'strength' || profile.goal === 'muscle') && <p><Rich text="Për forcë dhe muskuj, aerobia nuk mjafton. Shto dy ditë Fitnes në javë. <a>Ndrysho sportin</a>" tags={{ a: <Link to="/profili" /> }} /></p>}
        </>}
      >
        {hiLo && <Choice label={t('Lloji i orës')} options={[{ value: 'low', label: t('Pa kërcime') }, { value: 'hi-lo', label: t('Hi-Lo, me kërcime') }]} value={type} onChange={setType} />}
      </WeekView>
    </>
  );
}

function HiitWeek({ profile, health, lastTest, reload, settings, make, guide }: OwnWeek) {
  const history = useWorkouts({ remembered: true });
  const [type, setType] = useState<'low' | 'plus'>(profile.jumps ? 'plus' : 'low');
  if (history.error) return <LoadProblem title={t('Java ime')} message={history.error} />;
  if (!history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const program = buildHiitProgram(profile, health, { today: todayIso(), workouts: history.workouts });
  if (program.status !== 'ready') return <WithoutProgram profile={profile} settings={settings} status={program.status} health={health} />;
  const { stage, base, jumps, strength } = program;
  const lesson = (type === 'plus' && jumps) || program.class;
  const rest = restChoices(profile, health, history.workouts);
  return (
    <>
      <ProgramNotices profile={profile} health={health} />
      <WeekView
        sex={profile.sex} days={trainingDaysOf(profile)} workouts={withEdits(hiitWeek(lesson, strength, trainingDaysOf(profile)), [profile, health, { today: todayIso(), workouts: history.workouts }])} cardio={cardioAdvice(stage, profile)} rest={rest}
        advice={(workout) => (isHiit(workout) ? hiitEffort(lesson.effort) : isWalk(workout) ? AEROBICS_EFFORT : strengthEffort(stage))}
        start={(workout) => (isWalk(workout) ? null : isHiit(workout)
          ? <ClassLink to={`/ora-hiit${lesson.jumps ? '?lloji=plus' : ''}`} />
          : <StartButton workout={{ ...workout, plans: workout.exercises.map((e) => e.plan) }} />)}
        details={(workout) => (isHiit(workout) ? <HiitPlan lesson={lesson} exercises={workout.exercises} /> : isWalk(workout) ? <WalkDay minutes={profile.minutes} /> : undefined)}
        title={titleOf(profile)} guide={guide} from={profile.program_from} trained={history.workouts} pads={<><PicLink colors="timer" image={stopwatch} size={200} title={t('Kohëmatësi Tabata')} to="/kohematesi" /><DayPads travel run={<RunOffer {...{ profile, health }} workouts={history.workouts} />} /></>} make={make} offer={<><FirstDayOffer profile={profile} workouts={history.workouts} /><TestOffer {...{ profile, health, lastTest }} workouts={history.workouts} /></>} settings={<><ChangeDays profile={profile} reload={reload} />{strength.length > 0 && <ChangeExercises />}{settings}</>}
        notes={<>
          {strength.length > 0 && stage.tired && <p>{t('Dy stërvitjet e fundit ishin të rënda, prandaj ditët e forcës kanë një seri më pak te çdo ushtrim.')}</p>}
          {base && <p>{t('Java {week} nga {weeks} me intervale të lehta. Intervalet e forta vijnë pasi trupi të mësohet.', { week: stage.week, weeks: EASY_WEEKS })}</p>}
          {health?.needs_doctor && <p>{t('Ke konfirmuar se mjeku është pajtuar. Programi yt fillon në nivelin fillestar.')}</p>}
        </>}
      >
        {jumps && <Choice label={t('Lloji i orës')} options={[{ value: 'low', label: t('Pa kërcime') }, { value: 'plus', label: t('Me kërcime') }]} value={type} onChange={setType} />}
      </WeekView>
    </>
  );
}

function FunctionalWeek({ profile, health, lastTest, reload, settings, make, guide }: OwnWeek) {
  const history = useWorkouts({ remembered: true });
  const [type, setType] = useState<'low' | 'plus'>(profile.jumps ? 'plus' : 'low');
  if (history.error) return <LoadProblem title={t('Java ime')} message={history.error} />;
  if (!history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const program = buildFunctionalProgram(profile, health, { today: todayIso(), workouts: history.workouts });
  if (program.status !== 'ready') return <WithoutProgram profile={profile} settings={settings} status={program.status} health={health} />;
  const { stage, jumps } = program;
  const rest = restChoices(profile, health, history.workouts);
  return (
    <>
      <ProgramNotices profile={profile} health={health} />
      <WeekView
        sex={profile.sex} days={trainingDaysOf(profile)} workouts={withEdits(functionalWeek((type === 'plus' && jumps) || program.workouts, profile.days_per_week), [profile, health, { today: todayIso(), workouts: history.workouts }])} cardio={cardioAdvice(stage, profile)} rest={rest}
        advice={(workout) => (isWalk(workout) ? AEROBICS_EFFORT : strengthEffort(stage))}
        start={(workout) => !isWalk(workout) && <StartButton workout={{ ...workout, plans: workout.exercises.map((e) => e.plan) }} />}
        details={(workout) => (isWalk(workout) ? <WalkDay minutes={profile.minutes} /> : <FunctionalPlan workout={workout} />)}
        title={titleOf(profile)} guide={guide} from={profile.program_from} trained={history.workouts} pads={<DayPads travel run={<RunOffer {...{ profile, health }} workouts={history.workouts} />} />} make={make} offer={<><FirstDayOffer profile={profile} workouts={history.workouts} /><TestOffer {...{ profile, health, lastTest }} workouts={history.workouts} /></>} settings={<><ChangeDays profile={profile} reload={reload} /><ChangeExercises />{settings}</>}
        notes={<>
          {stage.easy && <p>{t('Java {week} nga {weeks} të lehta, për ta mësuar trupin me stërvitjen.', { week: stage.week, weeks: EASY_WEEKS })}</p>}
          {stage.returning && <p>{t('Po kthehesh pas një pushimi, prandaj tani ke një seri më pak te çdo ushtrim.')}</p>}
          {stage.tired && <p>{t('Dy stërvitjet e fundit ishin të rënda, prandaj tani ke një seri më pak te çdo ushtrim.')}</p>}
          {stage.easierWeek && <p>{t('Kjo është javë më e lehtë, me një seri më pak. Trupi pushon dhe forcohet.')}</p>}
          {health?.needs_doctor && <p>{t('Ke konfirmuar se mjeku është pajtuar. Programi yt fillon në nivelin fillestar.')}</p>}
        </>}
      >
        {jumps && <Choice label={t('Lloji i stërvitjes')} options={[{ value: 'low', label: t('Pa kërcime') }, { value: 'plus', label: t('Me kërcime') }]} value={type} onChange={setType} />}
      </WeekView>
    </>
  );
}

const WeekSummary = ({ minutes, advice }: { minutes: number; advice: string }) => (
  <>
    <div className="panel-title"><h2>{t('Lëvizje në javë')}</h2></div>
    <p className="class-minutes"><b>{minutes}</b> {t('minuta')}</p>
    <p>{advice}</p>
  </>
);

/** What a member with a personal program should know before the week. */
function ProgramNotices({ profile, health }: Pick<OwnWeek, 'profile' | 'health'>) {
  const areas = soreNames(health);
  const outdated = profile.birth_year === null || profile.trained_lately === null || (health && health.questions_version < HEALTH_VERSION);
  return (
    <>
      {!health && <NoHealthAnswers />}
      {outdated && (
        <Notice>
          <p><Rich text="<b>Kemi pyetje të reja për programin tënd.</b> Përgjigju para stërvitjes së ardhshme, që programi të jetë i sigurt për ty. <a>Hap pyetjet</a>" tags={{ a: <Link to="/fillimi" /> }} /></p>
        </Notice>
      )}
      {areas && (
        <Notice>
          <p><Rich text={'<b>Ke shënuar dhimbje: {areas}.</b> I kemi hequr ushtrimet që i ngarkojnë më shumë. Nëse një ushtrim prapë të dhemb, ndalo.'} values={{ areas }} /></p>
        </Notice>
      )}
    </>
  );
}

/** A page without days to show: only what the member can read or do instead. */
const PlainWeek = ({ profile, title = titleOf(profile), health, settings, children }: Pick<OwnWeek, 'profile' | 'health' | 'settings'> & { title?: string; children: ReactNode }) => (
  <section className="my-week">
    <Poster title={title} image={sportLooks[profile.sport ?? 'fitness'].alone} size={[210, 340]} />
    <div className="week-part my-week__plain">
      {children}
      <div className="pics"><DayPads careful={!mayTrain(health)} run={<RunOffer {...{ profile, health }} />} />{settings}</div>
    </div>
  </section>
);

const WithoutProgram = ({ profile, settings, ...props }: Pick<OwnWeek, 'profile' | 'settings'> & Parameters<typeof NoProgram>[0]) => (
  <PlainWeek profile={profile} health={props.health} settings={settings}><NoProgram {...props} /></PlainWeek>
);

function FitnessWeek({ profile, health, lastTest, reload, settings, make, guide }: OwnWeek) {
  const history = useWorkouts({ remembered: true });
  if (history.error) return <LoadProblem title={t('Java ime')} message={history.error} />;
  if (!history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const training = { today: todayIso(), workouts: history.workouts };
  const program = buildFitnessProgram(profile, health, training);
  if (program.status !== 'ready') return <WithoutProgram profile={profile} settings={settings} status={program.status} health={health} />;
  const stage = stageOf(profile, health, training);
  const { name, info } = splitOf(program.split);
  const rest = restChoices(profile, health, history.workouts);
  return (
    <>
      <ProgramNotices profile={profile} health={health} />
      <WeekView sex={profile.sex} days={trainingDaysOf(profile)} workouts={withEdits(fitnessWeek(program.workouts, profile.days_per_week), [profile, health, training])} advice={(workout) => (isWalk(workout) ? AEROBICS_EFFORT : strengthEffort(stage))}
        details={(workout) => (isWalk(workout) ? <WalkDay minutes={profile.minutes} /> : undefined)}
        cardio={cardioAdvice(stage, profile)} rest={rest} start={(workout) => !isWalk(workout) && <StartButton workout={{ ...workout, plans: workout.exercises.map((e) => e.plan) }} />}
        title={titleOf(profile)} guide={guide} from={profile.program_from} trained={history.workouts} pads={<DayPads travel run={<RunOffer {...{ profile, health }} workouts={history.workouts} />} />} make={make} offer={<><FirstDayOffer profile={profile} workouts={history.workouts} /><TestOffer {...{ profile, health, lastTest }} workouts={history.workouts} /></>}
        settings={<><ChangeDays profile={profile} reload={reload} /><ChangeSplit profile={profile} current={program.split} choices={splitChoices(profile, health, training)} reload={reload} /><ChangeExercises />{settings}</>}
        notes={<>
          <p><Rich text="<b>{name}.</b> {info}" values={{ name, info }} /></p>
          {stage.easy && <p>{t('Java {week} nga {weeks} të lehta, për ta mësuar trupin me stërvitjen.', { week: stage.week, weeks: EASY_WEEKS })}</p>}
          {stage.returning && <p>{t('Po kthehesh pas një pushimi, prandaj tani ke një seri më pak te çdo ushtrim.')}</p>}
          {stage.tired && <p>{t('Dy stërvitjet e fundit ishin të rënda, prandaj tani ke një seri më pak te çdo ushtrim.')}</p>}
          {stage.easierWeek && <p>{t('Kjo është javë më e lehtë, me një seri më pak. Trupi pushon dhe forcohet.')}</p>}
          {health?.needs_doctor && <p>{t('Ke konfirmuar se mjeku është pajtuar. Programi yt fillon në nivelin fillestar.')}</p>}
          {profile.place === 'swim' && <p>{t('Ky program është për palestrën. Programi i notit vjen më vonë.')}</p>}
        </>}
      />
    </>
  );
}

/** The program the member made. */
function MadeWeek({ profile, health, own, reload, settings, guide }: OwnWeek & { own: OwnProgram }) {
  const history = useWorkouts({ remembered: true });
  if (history.error) return <LoadProblem title={t('Java ime')} message={history.error} />;
  if (!history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const training = { today: todayIso(), workouts: history.workouts };
  const stage = stageOf(profile, health, training);
  const rest = restChoices(profile, health, history.workouts);
  const { days, workouts, leftOut } = ownWeek(own, stage, health);
  const change = <><PicLink colors="own" image={program} size={240} label={t('Ushtrimet')} title={t('Ndrysho programin tim')} to={`/programi-im/${own.id}`} />{settings}</>;
  const notices = (
    <>
      {!health && <NoHealthAnswers />}
      {leftOut > 0 && <Notice><p>{t('Ushtrime që nuk u përshtaten më përgjigjeve të tua për shëndetin: {count}. Nuk shfaqen këtu. Ndërroji te "Ushtrimet".', { count: leftOut })}</p></Notice>}
    </>
  );
  if (!workouts.length) return <>{notices}<PlainWeek profile={profile} health={health} settings={change}>{null}</PlainWeek></>;
  return (
    <>
      {notices}
      <WeekView own sex={profile.sex} days={days} workouts={workouts} advice={strengthEffort(stage)} cardio={cardioAdvice(stage, profile)} rest={rest} start={(workout) => <StartButton workout={{ ...workout, plans: workout.exercises.map((e) => e.plan) }} />}
        title={titleOf(profile)} guide={guide} from={profile.program_from} trained={history.workouts} pads={<DayPads run={<RunOffer {...{ profile, health }} workouts={history.workouts} />} />} offer={<FirstDayOffer profile={profile} workouts={history.workouts} />} settings={change} make={<PlanNow own={own} careful={stage.careful} reload={reload} />}
      />
    </>
  );
}

/** Explains why there is no program, and what the member can do. */
function NoProgram({ status, health }: { status: Exclude<Program['status'], 'ready'>; health: SavedHealth | null }) {
  if (status === 'doctor') return <DoctorCheck />;
  return (
    <div className="notice">
      {status === 'pregnancy' ? (
        <p><Rich text="<b>Për shtatzëninë nuk kemi ende program.</b> Ky program duhet të shkruhet nga një specialist. Deri atëherë, pyet mjekun ose maminë cila lëvizje është e mirë për ty. Nëse ke lindur, ndrysho përgjigjet." /></p>
      ) : (
        <p><Rich text={'<b>Ke shënuar dhimbje: {areas}.</b> Pa ushtrimet që i ngarkojnë këto pjesë, mbeten shumë pak për një program të mirë. Fol së pari me mjekun ose fizioterapeutin.'} values={{ areas: soreNames(health) }} /></p>
      )}
      <ChangeAnswers />
    </div>
  );
}

const ChangeAnswers = () => <p><Link className="button button--quiet button--small" to="/profili#shendeti">{t('Ndrysho përgjigjet')}</Link></p>;

function DoctorCheck() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { busy, error, submit } = useSubmit(async () => {
    if (!user) return;
    await confirmDoctorAgreed(user.id);
    navigate('/fillimi/programi');
  });
  return (
    <>
      <div className="notice"><DoctorFirst /><ChangeAnswers /></div>
      <form className="confirm" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <Checkbox required>{t('E kam pyetur mjekun dhe më ka thënë se mund të stërvitem.')}</Checkbox>
        <div className="form__buttons">
          <button className="button button--accent" disabled={busy}>{busy ? t('Po ruhet…') : t('Shfaqe programin tim')}</button>
        </div>
        <FormError message={error} />
      </form>
    </>
  );
}

function soreNames(health: SavedHealth | null): string {
  return (health?.sore_areas ?? []).map((a) => labelOf(soreAreas, a).toLowerCase()).join(', ');
}

const DoctorFirst = () => (
  <p><Rich text="<b>Fol me mjekun para se të fillosh.</b> Sipas përgjigjeve të tua, duhet ta pyesësh mjekun nëse kjo stërvitje është e sigurt për ty." /></p>
);

const NoHealthAnswers = () => (
  <Notice>
    <p><Rich text="<b>Nuk ke përgjigje për shëndetin.</b> Nëse ke sëmundje, dhimbje ose je shtatzënë, pyet mjekun para se të fillosh. <a>Hap pyetjet</a>" tags={{ a: <Link to="/profili#shendeti" /> }} /></p>
  </Notice>
);

function Notice({ children }: { children: ReactNode }) {
  return <div className="gutter"><div className="notice container">{children}</div></div>;
}
