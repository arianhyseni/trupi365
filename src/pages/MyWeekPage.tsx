import { useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { confirmDoctorAgreed, type Account } from '../account/data';
import { HEALTH_VERSION, labelOf, soreAreas, type Profile, type SavedHealth } from '../account/options';
import { useWorkouts } from '../account/workouts';
import { useAccount } from '../account/useAccount';
import { StartButton } from '../components/StartButton';
import { useSubmit } from '../account/useSubmit';
import { Announcement } from '../components/Announcement';
import { ChangeDays } from '../components/ChangeDays';
import { ChangeSplit } from '../components/ChangeSplit';
import { Choice } from '../components/Choice';
import { ClassPlan } from '../components/ClassPlan';
import { HiitPlan } from '../components/HiitPlan';
import { Checkbox, FormError, FormPage } from '../components/FormParts';
import { WeekView } from '../components/WeekView';
import { EASY_WEEKS } from '../lib/progress';
import { buildAerobicsProgram, walkingAdvice, weeklyMinutes } from '../lib/aerobics';
import { buildHiitProgram } from '../lib/hiit';
import { buildFitnessProgram, cardioAdvice, splitChoices, stageOf, type Program } from '../lib/program';
import { hiitEffort, strengthEffort } from '../lib/effort';
import { useSportColor } from '../lib/useSportColor';
import { AEROBICS_EFFORT, SENIOR_AEROBICS } from '../data/aerobicsProgram';
import { splitOf } from '../data/splits';
import { todayIso } from '../lib/date';
import { aerobicsWeek, fitnessWeek, hiitWeek, isHiit, mayTrain, sampleWeek, type WeekWorkout } from '../lib/week';
import { trainingDaysOf } from '../lib/trainingDays';
import { t } from '../i18n';
import { Rich } from '../components/Rich';

export function MyWeekPage() {
  const { account, error, reload } = useAccount();
  useSportColor(account?.profile?.sport);
  // The sport chosen on the first page, on its way to the questions.
  const { state } = useLocation();
  if (error) return <FormPage title={t('Java ime')}><FormError message={error} /></FormPage>;
  if (!account) return <p className="page-status" role="status">{t('Po hapet…')}</p>;

  const { profile, health } = account;
  if (!profile) return <Navigate to="/fillimi" replace state={state} />;

  return (
    <>
      <title>{t('Java ime, Trupi365')}</title>
      <Announcement />
      {!profile.sport && <Notice><p><Rich text="<b>Nuk ke zgjedhur ende sport.</b> <a>Zgjidh sportin</a>" tags={{ a: <Link to="/fillimi" state={state} /> }} /></p></Notice>}
      {profile.sport === 'fitness' ? <FitnessWeek profile={profile} health={health} reload={reload} /> : profile.sport === 'aerobics' ? <AerobicsWeek profile={profile} health={health} reload={reload} /> : profile.sport === 'hiit' ? <HiitWeek profile={profile} health={health} reload={reload} /> : <SampleWeek profile={profile} health={health} reload={reload} />}
      <div className="gutter">
        <div className="container">
          <Link className="button button--quiet" to="/profili">{t('Ndrysho sportin ose qëllimin')}</Link>
        </div>
      </div>
    </>
  );
}

const Title = ({ profile }: { profile: Profile }) => <h1 className="title">{t('Java jote, {first_name}', { first_name: profile.first_name })}</h1>;

const WeekTop = ({ profile, reload, children }: Pick<OwnWeek, 'profile' | 'reload'> & { children?: ReactNode }) => (
  <div className="my-week__top"><Title profile={profile} /><div className="my-week__buttons"><ChangeDays profile={profile} reload={reload} />{children}</div></div>
);

function SampleWeek({ profile, health, reload }: OwnWeek) {
  const areas = soreNames(health);
  return (
    <>
      {!health && <NoHealthAnswers />}
      {(health?.needs_doctor || areas) && (
        <Notice>
          {health?.needs_doctor && <DoctorFirst />}
          {areas && <p><Rich text={'<b>Ke shënuar dhimbje: {areas}.</b> Java nuk përshtatet ende vetvetiu, prandaj lëri ushtrimet që të shkaktojnë dhimbje.'} values={{ areas }} /></p>}
        </Notice>
      )}
      <WeekView sex={profile.sex} days={trainingDaysOf(profile)} workouts={sampleWeek(profile.place, profile.days_per_week)} start={mayTrain(health) ? (workout) => <StartButton workout={{ ...workout, plans: workout.exercises.map((e) => e.plan) }} /> : undefined}>
        <WeekTop profile={profile} reload={reload} />
      </WeekView>
    </>
  );
}

/** A training day without a workout. */
const isWalk = (workout: WeekWorkout) => workout.exercises.length === 0;

interface OwnWeek extends Account {
  profile: Profile;
  reload: () => Promise<void>;
}

function AerobicsWeek({ profile, health, reload }: OwnWeek) {
  const history = useWorkouts();
  const [type, setType] = useState<'low' | 'hi-lo'>('low');
  if (history.error) return <FormPage title={t('Java ime')}><FormError message={history.error} /></FormPage>;
  if (!history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const program = buildAerobicsProgram(profile, health, { today: todayIso(), workouts: history.workouts });
  if (program.status !== 'ready') return <WithoutProgram profile={profile} status={program.status} health={health} reload={reload} />;
  const { stage, hiLo } = program;
  const lesson = (type === 'hi-lo' && hiLo) || program.class;
  const days = profile.days_per_week;
  return (
    <>
      <ProgramNotices profile={profile} health={health} />
      <WeekView
        sex={profile.sex} days={trainingDaysOf(profile)} workouts={aerobicsWeek(lesson, days)}
        advice={stage.senior ? SENIOR_AEROBICS : AEROBICS_EFFORT} cardio={stage.afterBirth ? cardioAdvice(stage, profile) : walkingAdvice(lesson, days)}
        start={(workout) => !isWalk(workout) && (
          <div className="start"><Link className="button button--accent button--big" to={`/ora-e-aerobise${lesson.hiLo ? '?lloji=hi-lo' : ''}`}>{t('Fillo orën')}</Link><TravelLink /></div>
        )}
        details={(workout) => (isWalk(workout)
          ? <p>{t('Ec shpejt {minutes} minuta.', { minutes: lesson.minutes })}</p>
          : <ClassPlan lesson={lesson} floor={workout.exercises.filter((e) => e.sets > 0)} />)}
        summary={<WeekSummary minutes={weeklyMinutes(lesson, days)} advice={stage.afterBirth ? cardioAdvice(stage, profile) : walkingAdvice(lesson, days)} />}
      >
        <WeekTop profile={profile} reload={reload} />
        {stage.easy && <p className="muted">{t('Java {week} nga {weeks} të lehta, për ta mësuar trupin me stërvitjen.', { week: stage.week, weeks: EASY_WEEKS })}</p>}
        {health?.needs_doctor && <p className="muted">{t('Ke konfirmuar se mjeku është pajtuar. Programi yt fillon në nivelin fillestar.')}</p>}
        {(profile.goal === 'strength' || profile.goal === 'muscle') && <p className="muted"><Rich text="Për forcë dhe muskuj, aerobia nuk mjafton. Shto dy ditë Fitnes në javë. <a>Ndrysho sportin</a>" tags={{ a: <Link to="/profili" /> }} /></p>}
        {hiLo && <Choice label={t('Lloji i orës')} options={[{ value: 'low', label: t('Pa kërcime') }, { value: 'hi-lo', label: t('Hi-Lo, me kërcime') }]} value={type} onChange={setType} />}
      </WeekView>
    </>
  );
}

function HiitWeek({ profile, health, reload }: OwnWeek) {
  const history = useWorkouts();
  const [type, setType] = useState<'low' | 'plus'>('low');
  if (history.error) return <FormPage title={t('Java ime')}><FormError message={history.error} /></FormPage>;
  if (!history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const program = buildHiitProgram(profile, health, { today: todayIso(), workouts: history.workouts });
  if (program.status !== 'ready') return <WithoutProgram profile={profile} status={program.status} health={health} reload={reload} />;
  const { stage, base, jumps, strength } = program;
  const lesson = (type === 'plus' && jumps) || program.class;
  return (
    <>
      <ProgramNotices profile={profile} health={health} />
      <WeekView
        sex={profile.sex} days={trainingDaysOf(profile)} workouts={hiitWeek(lesson, strength, trainingDaysOf(profile))} cardio={cardioAdvice(stage, profile)}
        advice={(workout) => (isHiit(workout) ? hiitEffort(lesson.effort) : isWalk(workout) ? AEROBICS_EFFORT : strengthEffort(stage))}
        start={(workout) => (isWalk(workout) ? null : isHiit(workout)
          ? <div className="start"><Link className="button button--accent button--big" to={`/ora-hiit${lesson.jumps ? '?lloji=plus' : ''}`}>{t('Fillo orën')}</Link><TravelLink /></div>
          : <StartButton workout={{ ...workout, plans: workout.exercises.map((e) => e.plan) }}><TravelLink /></StartButton>)}
        details={(workout) => (isHiit(workout) ? <HiitPlan lesson={lesson} exercises={workout.exercises} /> : isWalk(workout) ? <p>{t('Ec shpejt {minutes} minuta.', { minutes: profile.minutes })}</p> : undefined)}
      >
        <WeekTop profile={profile} reload={reload} />
        {strength.length > 0 && stage.tired && <p className="muted">{t('Dy stërvitjet e fundit ishin të rënda, prandaj ditët e forcës kanë një seri më pak te çdo ushtrim.')}</p>}
        {base && <p className="muted">{t('Java {week} nga {weeks} me intervale të lehta. Intervalet e forta vijnë pasi trupi të mësohet.', { week: stage.week, weeks: EASY_WEEKS })}</p>}
        {health?.needs_doctor && <p className="muted">{t('Ke konfirmuar se mjeku është pajtuar. Programi yt fillon në nivelin fillestar.')}</p>}
        {jumps && <Choice label={t('Lloji i orës')} options={[{ value: 'low', label: t('Pa kërcime') }, { value: 'plus', label: t('Me kërcime') }]} value={type} onChange={setType} />}
      </WeekView>
    </>
  );
}

/** For days away from the usual place, or with little time. */
const TravelLink = () => <Link className="button button--quiet start__other" to="/udhetim">{t('Udhëtoj ose kam pak kohë')}</Link>;

const WeekSummary = ({ minutes, advice }: { minutes: number; advice: string }) => (
  <>
    <div className="panel-title"><h2>{t('Lëvizje në javë')}</h2></div>
    <p className="class-minutes"><b>{minutes}</b> {t('minuta')}</p>
    <p>{advice}</p>
  </>
);

/** What a member with a personal program should know before the week. */
function ProgramNotices({ profile, health }: Account & { profile: Profile }) {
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

const WithoutProgram = ({ profile, ...props }: { profile: Profile } & Parameters<typeof NoProgram>[0]) => (
  <section className="my-week gutter">
    <div className="container">
      <Title profile={profile} />
      <NoProgram {...props} />
    </div>
  </section>
);

function FitnessWeek({ profile, health, reload }: OwnWeek) {
  const history = useWorkouts();
  if (history.error) return <FormPage title={t('Java ime')}><FormError message={history.error} /></FormPage>;
  if (!history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const training = { today: todayIso(), workouts: history.workouts };
  const program = buildFitnessProgram(profile, health, training);
  if (program.status !== 'ready') return <WithoutProgram profile={profile} status={program.status} health={health} reload={reload} />;
  const stage = stageOf(profile, health, training);
  const { name, info } = splitOf(program.split);
  return (
    <>
      <ProgramNotices profile={profile} health={health} />
      <WeekView sex={profile.sex} days={trainingDaysOf(profile)} workouts={fitnessWeek(program.workouts, profile.days_per_week)} advice={(workout) => (isWalk(workout) ? AEROBICS_EFFORT : strengthEffort(stage))}
        details={(workout) => (isWalk(workout) ? <p>{t('Ec shpejt {minutes} minuta.', { minutes: profile.minutes })}</p> : undefined)}
        cardio={cardioAdvice(stage, profile)} start={(workout) => !isWalk(workout) && <StartButton workout={{ ...workout, plans: workout.exercises.map((e) => e.plan) }}><TravelLink /></StartButton>}
      >
        <WeekTop profile={profile} reload={reload}><ChangeSplit profile={profile} current={program.split} choices={splitChoices(profile, health, training)} reload={reload} /></WeekTop>
        <p className="muted"><Rich text="<b>{name}.</b> {info}" values={{ name, info }} /></p>
        {stage.easy && <p className="muted">{t('Java {week} nga {weeks} të lehta, për ta mësuar trupin me stërvitjen.', { week: stage.week, weeks: EASY_WEEKS })}</p>}
        {stage.tired && <p className="muted">{t('Dy stërvitjet e fundit ishin të rënda, prandaj tani ke një seri më pak te çdo ushtrim.')}</p>}
        {stage.easierWeek && <p className="muted">{t('Kjo është javë më e lehtë, me një seri më pak. Trupi pushon dhe forcohet.')}</p>}
        {health?.needs_doctor && <p className="muted">{t('Ke konfirmuar se mjeku është pajtuar. Programi yt fillon në nivelin fillestar.')}</p>}
        {profile.place === 'swim' && <p className="muted">{t('Ky program është për palestrën. Programi i notit vjen më vonë.')}</p>}
      </WeekView>
    </>
  );
}

/** Explains why there is no program, and what the member can do. */
function NoProgram({ status, health, reload }: { status: Exclude<Program['status'], 'ready'>; health: SavedHealth | null; reload: () => Promise<void> }) {
  if (status === 'doctor') return <DoctorCheck reload={reload} />;
  return (
    <div className="notice">
      {status === 'pregnancy' ? (
        <p><Rich text="<b>Për shtatzëninë nuk kemi ende program.</b> Ky program duhet të shkruhet nga një specialist. Deri atëherë, pyet mjekun ose maminë cila lëvizje është e mirë për ty. Nëse ke lindur, ndrysho përgjigjet." /></p>
      ) : (
        <p><Rich text={'<b>Ke shënuar dhimbje: {areas}.</b> Pa ushtrimet që i ngarkojnë këto pjesë, mbeten shumë pak për një program të mirë. Fol së pari me mjekun ose fizioterapeutin.'} values={{ areas: soreNames(health) }} /></p>
      )}
      <p><Link to="/profili#shendeti">{t('Ndrysho përgjigjet')}</Link></p>
    </div>
  );
}

function DoctorCheck({ reload }: { reload: () => Promise<void> }) {
  const { user } = useAuth();
  const { busy, error, submit } = useSubmit(async () => {
    if (!user) return;
    await confirmDoctorAgreed(user.id);
    await reload();
  });
  return (
    <>
      <div className="notice"><DoctorFirst /></div>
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
