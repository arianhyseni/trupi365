import { useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { confirmDoctorAgreed, deleteAccount, deleteHealth, type Account } from '../account/data';
import { HEALTH_VERSION, goals, labelOf, soreAreas, sports, type Profile, type SavedHealth } from '../account/options';
import { supabase } from '../account/supabase';
import { keepOpenWorkout, readOpenWorkout, useWorkouts } from '../account/workouts';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { Announcement } from '../components/Announcement';
import { BodyCard } from '../components/BodyCard';
import { Fold } from '../components/Fold';
import { Checkbox, FormError, FormPage } from '../components/FormParts';
import { WeekView } from '../components/WeekView';
import { placeOptions } from '../data/plans';
import { EASY_WEEKS } from '../lib/progress';
import { buildFitnessProgram, cardioAdvice, stageOf, type Program } from '../lib/program';
import { useSportColor } from '../lib/useSportColor';
import { formatDate, todayIso } from '../lib/date';
import { newDraft } from '../lib/training';
import { mayTrain, programWeek, sampleWeek, type WeekWorkout } from '../lib/week';

export function MyWeekPage() {
  const { account, error, reload } = useAccount();
  useSportColor(account?.profile?.sport);
  // The sport chosen on the first page, on its way to the questions.
  const { state } = useLocation();
  if (error) return <FormPage title="Java ime"><FormError message={error} /></FormPage>;
  if (!account) return <p className="page-status" role="status">Po hapet…</p>;

  const { profile, health } = account;
  if (!profile) return <Navigate to="/fillimi" replace state={state} />;
  const sport = profile.sport && labelOf(sports, profile.sport);
  const time = `${profile.days_per_week} ditë në javë`;

  return (
    <>
      <title>Java ime, Trupi365</title>
      <Announcement />
      {profile.sport === 'fitness' ? <FitnessWeek profile={profile} health={health} reload={reload} /> : <SampleWeek profile={profile} health={health} />}
      <section className="gutter">
        <div className="container card folds">
          <BodyCard profile={profile} onSaved={reload} />
          <Fold title="Përgjigjet e tua" note={[sport ?? 'Zgjidh sportin', labelOf(goals, profile.goal), time].join(', ')} open={!sport}>
            <dl className="facts">
              <div><dt>Sporti</dt><dd>{sport ?? <Link to="/fillimi" state={state}>Zgjidh sportin</Link>}</dd></div>
              <div><dt>Qëllimi</dt><dd>{labelOf(goals, profile.goal)}{profile.target_date && `, deri më ${formatDate(profile.target_date)}`}</dd></div>
              <div><dt>Vendi</dt><dd>{labelOf(placeOptions, profile.place)}</dd></div>
              <div><dt>Koha</dt><dd>{time}, {profile.minutes} minuta</dd></div>
            </dl>
            <Link className="button button--quiet" to="/fillimi">Ndrysho përgjigjet</Link>
          </Fold>
          <AccountSettings hasHealth={health !== null} onHealthDeleted={reload} />
        </div>
      </section>
    </>
  );
}

const Title = ({ profile }: { profile: Profile }) => <h1 className="title">Java jote, {profile.first_name}</h1>;

function SampleWeek({ profile, health }: { profile: Profile; health: SavedHealth | null }) {
  const areas = soreNames(health);
  return (
    <>
      {!health && <NoHealthAnswers />}
      {(health?.needs_doctor || areas) && (
        <Notice>
          {health?.needs_doctor && <DoctorFirst />}
          {areas && <p><b>Ke shënuar dhimbje: {areas}.</b> Java nuk përshtatet ende vetvetiu, prandaj lëri ushtrimet që të shkaktojnë dhimbje.</p>}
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
      keepOpenWorkout(userId, { draft, intro: workout.intro, startedAt: Date.now(), current: 0, rest: null });
    }
    navigate('/stervitja');
  };
  return (
    <div className="start">
      <button type="button" className="button button--accent button--big" onClick={start}>{open ? 'Vazhdo stërvitjen e hapur' : 'Fillo stërvitjen'}</button>
      {open && <p className="muted">{open.draft.name}, {formatDate(open.draft.date)}. Mbaroje para se të fillosh një tjetër.</p>}
    </div>
  );
}

const EFFORT =
  'Zgjidh një peshë me të cilën mund të bësh edhe 2 ose 3 përsëritje më shumë, dhe ndalo aty. Kur e arrin numrin më të lartë në çdo seri, dy stërvitje radhazi, faqja të sugjeron peshë më të madhe ose një variant më të vështirë.';
const BEGINNER_EFFORT = EFFORT.replace('2 ose 3', '3 ose 4');
const SENIOR_EFFORT = 'Puno me lodhje mesatare, 5 ose 6 nga 10, dhe pusho plotësisht mes serive. Tri ditë në javë ushtro drejtpeshimin: qëndro në një këmbë pranë një karrigeje, 10 deri 30 sekonda për këmbë.';

function FitnessWeek({ profile, health, reload }: Omit<Account, 'profile'> & { profile: Profile; reload: () => Promise<void> }) {
  const history = useWorkouts();
  if (history.error) return <FormPage title="Java ime"><FormError message={history.error} /></FormPage>;
  if (!history.workouts) return <p className="page-status" role="status">Po hapet…</p>;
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
          <p><b>Kemi pyetje të reja për programin tënd.</b> Përgjigju para stërvitjes së ardhshme, që programi të jetë i sigurt për ty. <Link to="/fillimi">Hap pyetjet</Link></p>
        </Notice>
      )}
      {areas && (
        <Notice>
          <p><b>Ke shënuar dhimbje: {areas}.</b> I kemi hequr ushtrimet që i ngarkojnë më shumë. Nëse një ushtrim prapë të dhemb, ndalo.</p>
        </Notice>
      )}
      <WeekView sex={profile.sex} days={profile.days_per_week} workouts={programWeek(program.workouts)} advice={stage.senior ? SENIOR_EFFORT : stage.level === 'beginner' ? BEGINNER_EFFORT : EFFORT} cardio={cardioAdvice(stage, profile)} start={(workout) => <StartButton workout={workout} />}>
        <Title profile={profile} />
        {stage.easy && <p className="muted">Java {stage.week} nga {EASY_WEEKS} të lehta, për ta mësuar trupin me stërvitjen.</p>}
        {stage.easierWeek && <p className="muted">Kjo është javë më e lehtë, me një seri më pak. Trupi pushon dhe forcohet.</p>}
        {health?.needs_doctor && <p className="muted">Ke konfirmuar se mjeku është pajtuar. Programi yt fillon në nivelin fillestar.</p>}
        {profile.place === 'swim' && <p className="muted">Ky program është për palestrën. Programi i notit vjen më vonë.</p>}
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
        <p><b>Për shtatzëninë nuk kemi ende program.</b> Ky program duhet të shkruhet nga një specialist. Deri atëherë, pyet mjekun ose maminë cila lëvizje është e mirë për ty. Nëse ke lindur, ndrysho përgjigjet.</p>
      ) : (
        <p><b>Ke shënuar dhimbje: {soreNames(health)}.</b> Pa ushtrimet që i ngarkojnë këto pjesë, mbeten shumë pak për një program të mirë. Fol së pari me mjekun ose fizioterapeutin.</p>
      )}
      <p><Link to="/fillimi">Ndrysho përgjigjet</Link></p>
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
        <Checkbox required>E kam pyetur mjekun dhe më ka thënë se mund të stërvitem.</Checkbox>
        <div className="form__buttons">
          <button className="button button--accent" disabled={busy}>{busy ? 'Po ruhet…' : 'Shfaqe programin tim'}</button>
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
  <p><b>Fol me mjekun para se të fillosh.</b> Sipas përgjigjeve të tua, duhet ta pyesësh mjekun nëse kjo stërvitje është e sigurt për ty.</p>
);

const NoHealthAnswers = () => (
  <Notice>
    <p><b>Nuk ke përgjigje për shëndetin.</b> Nëse ke sëmundje, dhimbje ose je shtatzënë, pyet mjekun para se të fillosh. <Link to="/fillimi">Hap pyetjet</Link></p>
  </Notice>
);

function Notice({ children }: { children: ReactNode }) {
  return <div className="gutter"><div className="notice container">{children}</div></div>;
}

function AccountSettings({ hasHealth, onHealthDeleted }: { hasHealth: boolean; onHealthDeleted: () => Promise<void> }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState<'health' | 'account' | null>(null);

  const signOut = useSubmit(async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  });
  const remove = useSubmit(async () => {
    if (confirming === 'health' && user) {
      await deleteHealth(user.id);
      await onHealthDeleted();
    } else if (confirming === 'account') {
      await deleteAccount();
      if (user) keepOpenWorkout(user.id, null);
      navigate('/', { replace: true });
    }
    setConfirming(null);
  });

  return (
    <Fold title="Llogaria" note={user?.email}>
      {confirming ? (
        <div className="confirm" role="group" aria-label="Konfirmo fshirjen">
          <p>
            <b>{confirming === 'health' ? 'T\'i fshijmë përgjigjet për shëndetin?' : 'Ta fshijmë llogarinë dhe të gjitha të dhënat e tua?'}</b> Kjo nuk kthehet mbrapa.
          </p>
          <div className="form__buttons">
            <button type="button" className="button button--quiet" autoFocus onClick={() => setConfirming(null)}>Jo, mbaji</button>
            <button type="button" className="button button--danger" disabled={remove.busy} onClick={() => remove.submit()}>{remove.busy ? 'Po fshihet…' : 'Po, fshiji'}</button>
          </div>
        </div>
      ) : (
        <div className="form__buttons">
          <button type="button" className="button button--quiet" disabled={signOut.busy} onClick={() => signOut.submit()}>Dil</button>
          {hasHealth && <button type="button" className="button button--quiet" onClick={() => setConfirming('health')}>Fshi përgjigjet për shëndetin</button>}
          <button type="button" className="button button--quiet" onClick={() => setConfirming('account')}>Fshi llogarinë</button>
        </div>
      )}
      <FormError message={remove.error ?? signOut.error} />
    </Fold>
  );
}
