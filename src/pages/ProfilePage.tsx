import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { deleteAccount, deleteHealth, saveHealth, updateProfile } from '../account/data';
import { equipmentOptions, goals, healthQuestions, labelOf, levels, soreAreas, sports, type Profile, type SavedHealth } from '../account/options';
import { supabase } from '../account/supabase';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { keepOpenWorkout } from '../account/workouts';
import { BodyFields } from '../components/BodyFields';
import { sexOptions } from '../components/Choice';
import { ConfirmBox } from '../components/ConfirmBox';
import { Fold } from '../components/Fold';
import { Field, FormError, FormPage } from '../components/FormParts';
import { GoalFields, HealthFields, WeekFields, goalProblem, healthAnswers, healthDraft, healthProblem, homeEquipment } from '../components/ProfileFields';
import { placeOptions } from '../data/plans';
import { BIRTH_YEAR_PROBLEM, bodyText, readBirthYear, readBody } from '../lib/body';
import { formatDate } from '../lib/date';
import { formatNumber } from '../lib/text';
import { useSportColor } from '../lib/useSportColor';

const EMPTY = 'E pashënuar';

/** Everything the member told us, with the account itself. Each part opens and changes on its own. */
export function ProfilePage() {
  const { user } = useAuth();
  const { account, error, reload } = useAccount();
  useSportColor(account?.profile?.sport);
  if (error) return <FormPage title="Profili im"><FormError message={error} /></FormPage>;
  if (!account) return <p className="page-status" role="status">Po hapet…</p>;

  const { profile, health } = account;
  if (!profile) return <Navigate to="/fillimi" replace />;
  return (
    <section className="profile gutter">
      <title>Profili im, Trupi365</title>
      <div className="profile__top">
        <span className="profile__letter" aria-hidden="true">{[...profile.first_name.trim()][0]?.toUpperCase()}</span>
        <div>
          <h1 className="title">Profili im</h1>
          <p className="muted">{profile.first_name}, {user?.email}</p>
        </div>
      </div>
      <div className="card folds">
        <PersonSection profile={profile} health={health} reload={reload} />
        <GoalSection profile={profile} reload={reload} />
        <WeekSection profile={profile} reload={reload} />
        <HealthSection profile={profile} health={health} reload={reload} />
        <AccountSection />
      </div>
    </section>
  );
}

interface SectionProps {
  /** The #part of the address that opens the form directly. */
  id: string;
  title: string;
  note: string;
  editLabel?: string;
  /** Buttons next to the edit button. */
  more?: ReactNode;
  /** Shown while the form is closed. */
  children: ReactNode;
  form: (close: () => void) => ReactNode;
}

function Section({ id, title, note, editLabel = 'Ndrysho', more, children, form }: SectionProps) {
  const linked = useLocation().hash === `#${id}`;
  const [editing, setEditing] = useState(linked);
  const ref = useRef<HTMLDetailsElement>(null);
  // The answers load after the page opens, so the jump to this part waits for them.
  useEffect(() => { if (linked) ref.current?.scrollIntoView(); }, [linked]);
  return (
    <Fold title={title} note={note} open={linked} ref={ref}>
      {editing ? form(() => setEditing(false)) : (
        <>
          {children}
          <div className="form__buttons">
            <button type="button" className="button button--quiet" onClick={() => setEditing(true)}>{editLabel}</button>
            {more}
          </div>
        </>
      )}
    </Fold>
  );
}

interface EditFormProps {
  /** Says what is missing or wrong, before anything is saved. */
  check: () => string | null;
  save: () => Promise<void>;
  reload: () => Promise<void>;
  close: () => void;
  children: ReactNode;
}

function EditForm({ check, save, reload, close, children }: EditFormProps) {
  const [problem, setProblem] = useState<string | null>(null);
  const { busy, error, submit } = useSubmit(async () => {
    await save();
    await reload();
    close();
  });
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const found = check();
    setProblem(found);
    if (!found) submit();
  };
  return (
    <form className="form" onSubmit={onSubmit}>
      {children}
      <FormError message={problem ?? error} />
      <div className="form__buttons">
        <button type="button" className="button button--quiet" onClick={close}>Anulo</button>
        <button className="button button--accent" disabled={busy}>{busy ? 'Po ruhet…' : 'Ruaj'}</button>
      </div>
    </form>
  );
}

function Facts({ rows }: { rows: [name: string, value: ReactNode][] }) {
  return <dl className="facts">{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
}

interface PartProps {
  profile: Profile;
  reload: () => Promise<void>;
}

/** The signed-in member. Every form here is behind MembersOnly. */
function useUserId(): string {
  const { user } = useAuth();
  if (!user) throw new Error('Not signed in');
  return user.id;
}

function PersonSection({ profile, health, reload }: PartProps & { health: SavedHealth | null }) {
  const sex = labelOf(sexOptions, profile.sex);
  const height = profile.height_cm === null ? null : `${profile.height_cm} cm`;
  const weight = profile.weight_kg === null ? null : `${formatNumber(profile.weight_kg)} kg`;
  return (
    <Section id="une" title="Rreth teje" note={[sex, height, weight].filter(Boolean).join(', ')} form={(close) => <PersonForm {...{ profile, health, reload, close }} />}>
      <Facts rows={[['Emri', profile.first_name], ['Gjinia', sex], ['Viti i lindjes', profile.birth_year ?? EMPTY], ['Gjatësia', height ?? EMPTY], ['Pesha', weight ?? EMPTY]]} />
    </Section>
  );
}

function PersonForm({ profile, health, reload, close }: PartProps & { health: SavedHealth | null; close: () => void }) {
  const userId = useUserId();
  const [name, setName] = useState(profile.first_name);
  const [sex, setSex] = useState(profile.sex);
  const [text, setText] = useState(() => bodyText(profile));
  const [birthYear, setBirthYear] = useState(profile.birth_year?.toString() ?? '');
  const [draft, setDraft] = useState(() => healthDraft(health, profile.sex));
  // Some health questions depend on the gender, so saved answers are checked again when it changes.
  const askHealth = health !== null && sex !== profile.sex;

  const check = () => {
    const body = readBody(sex, text);
    if ('problem' in body) return body.problem;
    if (readBirthYear(birthYear) === null) return BIRTH_YEAR_PROBLEM;
    return askHealth ? healthProblem(draft, sex) : null;
  };
  const save = async () => {
    const body = readBody(sex, text);
    if ('problem' in body) return;
    // Health goes first: if the second step fails, the member is never left with a gender whose questions were not asked.
    if (askHealth) await saveHealth(healthAnswers(draft, sex));
    await updateProfile(userId, { ...body, first_name: name.trim(), birth_year: readBirthYear(birthYear) });
  };

  return (
    <EditForm {...{ check, save, reload, close }}>
      <Field label="Emri" autoComplete="given-name" required maxLength={60} pattern=".*\S.*" value={name} onChange={(e) => setName(e.target.value)} />
      <BodyFields sex={sex} text={text} onSex={setSex} onText={setText} />
      <Field label="Viti i lindjes" inputMode="numeric" autoComplete="bday-year" required maxLength={4} value={birthYear} onChange={(e) => setBirthYear(e.target.value)} />
      {askHealth && (
        <>
          <p><b>Disa pyetje për shëndetin varen nga gjinia.</b> Kontrolloji edhe një herë.</p>
          <HealthFields sex={sex} value={draft} onChange={(changes) => setDraft((d) => ({ ...d, ...changes }))} />
        </>
      )}
    </EditForm>
  );
}

function GoalSection({ profile, reload }: PartProps) {
  const sport = profile.sport ? labelOf(sports, profile.sport) : EMPTY;
  const goal = labelOf(goals, profile.goal);
  return (
    <Section id="sporti" title="Sporti dhe qëllimi" note={`${sport}, ${goal}`} form={(close) => <GoalForm {...{ profile, reload, close }} />}>
      <Facts rows={[
        ['Sporti', sport],
        ['Qëllimi', goal],
        ['Deri kur', profile.target_date ? formatDate(profile.target_date) : 'Pa datë'],
        ['Përvoja', labelOf(levels, profile.level)],
        ['Stërvitur në 3 muajt e fundit', profile.trained_lately === null ? EMPTY : profile.trained_lately ? 'Po' : 'Jo'],
      ]} />
    </Section>
  );
}

function GoalForm({ profile, reload, close }: PartProps & { close: () => void }) {
  const userId = useUserId();
  const { sport, goal, target_date, level, trained_lately } = profile;
  const [value, setValue] = useState({ sport, goal, target_date, level, trained_lately });
  return (
    <EditForm check={() => goalProblem(value)} save={() => updateProfile(userId, value)} {...{ reload, close }}>
      <GoalFields value={value} onChange={(changes) => setValue((v) => ({ ...v, ...changes }))} />
    </EditForm>
  );
}

function WeekSection({ profile, reload }: PartProps) {
  const place = labelOf(placeOptions, profile.place);
  const days = `${profile.days_per_week} ditë në javë`;
  const equipment = profile.equipment.map((e) => labelOf(equipmentOptions, e)).join(', ') || 'Asgjë';
  return (
    <Section id="java" title="Koha dhe vendi" note={`${place}, ${days}`} form={(close) => <WeekForm {...{ profile, reload, close }} />}>
      <Facts rows={[
        ['Vendi', place],
        ...(profile.place === 'home' ? [['Pajisjet', equipment] as [string, string]] : []),
        ['Ditët', days],
        ['Koha', `${profile.minutes} minuta në ditë`],
      ]} />
    </Section>
  );
}

function WeekForm({ profile, reload, close }: PartProps & { close: () => void }) {
  const userId = useUserId();
  const { place, equipment, days_per_week, minutes } = profile;
  const [value, setValue] = useState({ place, equipment, days_per_week, minutes });
  return (
    <EditForm check={() => null} save={() => updateProfile(userId, { ...value, equipment: homeEquipment(value) })} {...{ reload, close }}>
      <WeekFields value={value} onChange={(changes) => setValue((v) => ({ ...v, ...changes }))} />
    </EditForm>
  );
}

function HealthSection({ profile, health, reload }: PartProps & { health: SavedHealth | null }) {
  const userId = useUserId();
  const [deleting, setDeleting] = useState(false);
  const remove = useSubmit(async () => {
    await deleteHealth(userId);
    await reload();
    setDeleting(false);
  });
  const yes = health ? healthQuestions.filter((q) => health[q.key]) : [];

  if (deleting) {
    return (
      <Fold title="Shëndeti" note="Po fshihen përgjigjet" open>
        <ConfirmBox label="Konfirmo fshirjen" no="Jo, mbaji" yes={remove.busy ? 'Po fshihen…' : 'Po, fshiji'} danger busy={remove.busy} onNo={() => setDeleting(false)} onYes={() => remove.submit()}>
          <b>T'i fshijmë përgjigjet për shëndetin?</b> Kjo nuk kthehet mbrapa.
        </ConfirmBox>
        <FormError message={remove.error} />
      </Fold>
    );
  }
  return (
    <Section
      id="shendeti"
      title="Shëndeti"
      note={health ? 'Përgjigjet e tua dhe pjesët me dhimbje' : 'Pa përgjigje'}
      editLabel={health ? 'Ndrysho' : 'Përgjigju pyetjeve'}
      more={health && <button type="button" className="button button--quiet" onClick={() => setDeleting(true)}>Fshi përgjigjet</button>}
      form={(close) => <HealthForm {...{ profile, health, reload, close }} />}
    >
      {health ? (
        <>
          <Facts rows={[
            ['Përgjigje me Po', yes.length || 'Asnjë'],
            ['Dhimbje ose lëndim', health.sore_areas.map((a) => labelOf(soreAreas, a)).join(', ') || 'Askund'],
            ...(health.doctor_agreed_on ? [['Mjeku u pajtua', formatDate(health.doctor_agreed_on)] as [string, string]] : []),
          ]} />
          {yes.length > 0 && <ul className="profile__yes">{yes.map((q) => <li key={q.key}>{q.text}</li>)}</ul>}
        </>
      ) : (
        <p className="profile__empty">Pa këto përgjigje nuk mund të të themi nëse duhet të flasësh me mjekun para se të fillosh.</p>
      )}
    </Section>
  );
}

function HealthForm({ profile, health, reload, close }: PartProps & { health: SavedHealth | null; close: () => void }) {
  const [draft, setDraft] = useState(() => healthDraft(health, profile.sex));
  return (
    <EditForm check={() => healthProblem(draft, profile.sex)} save={() => saveHealth(healthAnswers(draft, profile.sex))} {...{ reload, close }}>
      <HealthFields sex={profile.sex} value={draft} onChange={(changes) => setDraft((d) => ({ ...d, ...changes }))} />
    </EditForm>
  );
}

function AccountSection() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const [sent, setSent] = useState(false);
  // Members who only use Google have no password here.
  const hasPassword = user?.app_metadata.providers?.includes('email');

  const signOut = useSubmit(async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  });
  // Goes through the email, so nobody else can change it on a phone that was left open.
  const password = useSubmit(async () => {
    if (!user?.email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, { redirectTo: `${location.origin}/fjalekalim-i-ri` });
    if (error) throw error;
    setSent(true);
  });
  const remove = useSubmit(async () => {
    await deleteAccount();
    if (user) keepOpenWorkout(user.id, null);
    navigate('/', { replace: true });
  });

  return (
    <Fold title="Llogaria" note={hasPassword ? 'Fjalëkalimi, dalja dhe fshirja' : 'Dalja dhe fshirja'}>
      {deleting ? (
        <ConfirmBox label="Konfirmo fshirjen" no="Jo, mbaje" yes={remove.busy ? 'Po fshihet…' : 'Po, fshije'} danger busy={remove.busy} onNo={() => setDeleting(false)} onYes={() => remove.submit()}>
          <b>Ta fshijmë llogarinë dhe të gjitha të dhënat e tua?</b> Kjo nuk kthehet mbrapa.
        </ConfirmBox>
      ) : (
        <>
          <Facts rows={[['Email', user?.email]]} />
          <div className="form__buttons">
            <button type="button" className="button button--quiet" disabled={signOut.busy} onClick={() => signOut.submit()}>Dil</button>
            {hasPassword && !sent && <button type="button" className="button button--quiet" disabled={password.busy} onClick={() => password.submit()}>{password.busy ? 'Po dërgohet…' : 'Ndrysho fjalëkalimin'}</button>}
            <button type="button" className="button button--quiet" onClick={() => setDeleting(true)}>Fshi llogarinë</button>
          </div>
          <p className="profile__sent" role="status">{sent && <>Të dërguam një lidhje te <b>{user?.email}</b>. Hape për ta zgjedhur fjalëkalimin e ri. Kërko edhe te "Spam".</>}</p>
        </>
      )}
      <FormError message={remove.error ?? signOut.error ?? password.error} />
    </Fold>
  );
}
