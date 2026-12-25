import type { ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { confirmDoctorAgreed, type Account } from '../account/data';
import { HEALTH_VERSION, labelOf, soreAreas, type Profile, type SavedHealth } from '../account/options';
import { keepOpenWorkout, readOpenWorkout, useWorkouts } from '../account/workouts';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { Announcement } from '../components/Announcement';
import { Checkbox, FormError, FormPage } from '../components/FormParts';
import { WeekView } from '../components/WeekView';
import { EASY_WEEKS } from '../lib/progress';
import { buildFitnessProgram, cardioAdvice, stageOf, type Program } from '../lib/program';
import { workoutName } from '../data/plans';
import { useSportColor } from '../lib/useSportColor';
import { formatDate, todayIso } from '../lib/date';
import { newDraft } from '../lib/training';
import { mayTrain, programWeek, sampleWeek, type WeekWorkout } from '../lib/week';
import { lang, t } from '../i18n';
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
      {profile.sport === 'fitness' ? <FitnessWeek profile={profile} health={health} reload={reload} /> : <SampleWeek profile={profile} health={health} />}
      <div className="gutter">
        <div className="container">
          <Link className="button button--quiet" to="/profili">{t('Ndrysho sportin, qëllimin ose ditët')}</Link>
        </div>
      </div>
    </>
  );
}

const Title = ({ profile }: { profile: Profile }) => <h1 className="title">{t('Java jote, {first_name}', { first_name: profile.first_name })}</h1>;

function SampleWeek({ profile, health }: { profile: Profile; health: SavedHealth | null }) {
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
      <WeekView sex={profile.sex} days={profile.days_per_week} workouts={sampleWeek(profile.place, profile.days_per_week)} start={mayTrain(health) ? (workout) => <StartButton workout={workout} /> : undefined}>
        <Title profile={profile} />
      </WeekView>
    </>
  );
}

/** Starts a workout, or goes back to the one that is still open. */
function StartButton({ workout }: { workout: WeekWorkout }) {
  const navigate = useNavigate();
  const userId = useAuth().user?.id;
  if (!userId) return null;
  const open = readOpenWorkout(userId);
  const start = () => {
    if (!open) {
      const draft = newDraft({ ...workout, plans: workout.exercises.map((e) => e.plan) }, todayIso());
      keepOpenWorkout(userId, { draft, lang, intro: workout.intro, startedAt: Date.now(), current: 0, rest: null });
    }
    navigate('/stervitja');
  };
  return (
    <div className="start">
      <button type="button" className="button button--accent button--big" onClick={start}>{open ? t('Vazhdo stërvitjen e hapur') : t('Fillo stërvitjen')}</button>
      {open && <p className="muted">{t('{name}, {date}. Mbaroje para se të fillosh një tjetër.', { name: workoutName(open.draft.name), date: formatDate(open.draft.date) })}</p>}
    </div>
  );
}

const effort = (few: number, many: number) =>
  t('Zgjidh një peshë me të cilën mund të bësh edhe {few} ose {many} përsëritje më shumë, dhe ndalo aty. Kur e arrin numrin më të lartë në çdo seri, dy stërvitje radhazi, faqja të sugjeron peshë më të madhe ose një variant më të vështirë.', { few, many });
const SENIOR_EFFORT = t('Puno me lodhje mesatare, 5 ose 6 nga 10, dhe pusho plotësisht mes serive. Tri ditë në javë ushtro drejtpeshimin: qëndro në një këmbë pranë një karrigeje, 10 deri 30 sekonda për këmbë.');

function FitnessWeek({ profile, health, reload }: Omit<Account, 'profile'> & { profile: Profile; reload: () => Promise<void> }) {
  const history = useWorkouts();
  if (history.error) return <FormPage title={t('Java ime')}><FormError message={history.error} /></FormPage>;
  if (!history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const training = { today: todayIso(), workouts: history.workouts };
  const program = buildFitnessProgram(profile, health, training);
  if (program.status !== 'ready') {
    return (
      <section className="my-week gutter">
        <div className="container">
          <Title profile={profile} />
          <NoProgram status={program.status} health={health} reload={reload} />
        </div>
      </section>
    );
  }
  const areas = soreNames(health);
  const stage = stageOf(profile, health, training);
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
      <WeekView sex={profile.sex} days={profile.days_per_week} workouts={programWeek(program.workouts)} advice={stage.senior ? SENIOR_EFFORT : stage.level === 'beginner' ? effort(3, 4) : effort(2, 3)} cardio={cardioAdvice(stage, profile)} start={(workout) => <StartButton workout={workout} />}>
        <Title profile={profile} />
        {stage.easy && <p className="muted">{t('Java {week} nga {weeks} të lehta, për ta mësuar trupin me stërvitjen.', { week: stage.week, weeks: EASY_WEEKS })}</p>}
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
