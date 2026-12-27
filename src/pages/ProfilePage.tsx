import { useState, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { deleteAccount, deleteHealth, resetAnswers, saveHealth, updateProfile } from '../account/data';
import { goals, healthQuestions, labelOf, soreAreas, sports, type Person, type Profile, type SavedHealth } from '../account/options';
import { supabase } from '../account/supabase';
import { useAccount } from '../account/useAccount';
import { useUserId } from '../account/useUserId';
import { useSubmit } from '../account/useSubmit';
import { keepOpenWorkout } from '../account/workouts';
import { BodyFields } from '../components/BodyFields';
import { sexOptions } from '../components/Choice';
import { ConfirmBox } from '../components/ConfirmBox';
import { EditForm } from '../components/EditForm';
import { Field, FormError, FormPage } from '../components/FormParts';
import { GoalFields, HealthFields, SportField, WeekFields, goalProblem, healthAnswers, healthDraft, healthProblem, homeEquipment, weekProblem } from '../components/ProfileFields';
import { Sheet } from '../components/Sheet';
import { placeOptions } from '../data/plans';
import { linkTo } from '../i18n/address';
import { sportLooks } from '../data/sportLooks';
import { BIRTH_YEAR_PROBLEM, bodyText, readBirthYear, readBody } from '../lib/body';
import { formatDate } from '../lib/date';
import { formatNumber } from '../lib/text';
import { trainingDaysOf } from '../lib/trainingDays';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';
import { Rich } from '../components/Rich';

type Part = 'une' | 'sporti' | 'java' | 'shendeti' | 'llogaria' | 'rifillimi';

const titles: Record<Part, string> = { une: t('Rreth teje'), sporti: t('Sporti dhe qëllimi'), java: t('Koha dhe vendi'), shendeti: t('Shëndeti'), llogaria: t('Llogaria'), rifillimi: t('Fillo nga e para') };

/** Everything the member told us, with the account itself. Each square opens its own part. */
export function ProfilePage() {
  const { account, error, reload } = useAccount();
  // Other pages link to a #part, which opens at once.
  const linked = useLocation().hash.slice(1);
  const [open, setOpen] = useState<Part | null>(linked in titles ? (linked as Part) : null);
  useSportColor(account?.profile?.sport);
  if (error) return <FormPage title={t('Profili im')}><FormError message={error} /></FormPage>;
  if (!account) return <p className="page-status" role="status">{t('Po hapet…')}</p>;

  const { profile, health } = account;
  if (!profile) return <Navigate to="/fillimi" replace />;
  const close = () => setOpen(null);
  return (
    <section className="profile gutter">
      <title>{t('Profili im, Trupi365')}</title>
      <div className="profile__top">
        <div>
          <h1 className="title">{t('Profili im')}</h1>
          <p className="muted">{profile.first_name}</p>
        </div>
        <SignOutButton />
      </div>
      <div className="tiles">
        <SportTile profile={profile} onOpen={setOpen} />
        <PersonTile profile={profile} onOpen={setOpen} />
        <WeekTile profile={profile} onOpen={setOpen} />
        <Tile part="shendeti" icon={<path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z" />} onOpen={setOpen}>
          <b>{painText(health)}</b>
        </Tile>
        <Tile part="llogaria" icon={<><rect x="5" y="11" width="14" height="9" rx="3" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>} onOpen={setOpen}>
          <b>{t('Hyrja dhe fjalëkalimi')}</b>
        </Tile>
      </div>
      <div className="profile__reset">
        <button type="button" className="button button--quiet" aria-haspopup="dialog" onClick={() => setOpen('rifillimi')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4v4.5H9" /></svg>
          {titles.rifillimi}
        </button>
      </div>
      {open && (
        <Sheet key={open} title={titles[open]} keepOpen onClose={close}>
          {open === 'une' && <PersonForm {...{ profile, health, reload, close }} />}
          {open === 'sporti' && <GoalForm {...{ profile, reload, close }} />}
          {open === 'java' && <WeekForm {...{ profile, reload, close }} />}
          {open === 'shendeti' && <Health {...{ profile, health, reload, close }} />}
          {open === 'llogaria' && <AccountActions />}
          {open === 'rifillimi' && <Reset {...{ profile, close }} />}
        </Sheet>
      )}
    </section>
  );
}

function SignOutButton() {
  const { busy, error, submit } = useSubmit(async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  });
  return (
    <>
      <button type="button" className="button button--quiet" disabled={busy} onClick={() => submit()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h3M15 8l4 4-4 4M19 12H9" /></svg>
        {t('Dil')}
      </button>
      <FormError message={error} />
    </>
  );
}

interface TileProps {
  part: Part;
  icon?: ReactNode;
  className?: string;
  onOpen: (part: Part) => void;
  children: ReactNode;
}

function Tile({ part, icon, className = '', onOpen, children }: TileProps) {
  return (
    <button type="button" className={`tile ${className}`} aria-haspopup="dialog" onClick={() => onOpen(part)}>
      <span className="tile__name">{titles[part]}{icon && <svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>}</span>
      <span className="tile__value">{children}</span>
    </button>
  );
}

type SummaryProps = { profile: Profile } & Pick<TileProps, 'onOpen'>;

function SportTile({ profile, onOpen }: SummaryProps) {
  const look = profile.sport && sportLooks[profile.sport];
  return (
    <Tile part="sporti" className="tile--sport" onOpen={onOpen}>
      {look && <img src={look.small} alt="" width="480" height="480" />}
      <b>{profile.sport ? (look?.shortName ?? labelOf(sports, profile.sport)) : t('Zgjidh sportin')}</b>
      <span>{labelOf(goals, profile.goal)}</span>
    </Tile>
  );
}

/** The weight in large, or the height when there is no weight. Both are optional. */
function PersonTile({ profile, onOpen }: SummaryProps) {
  const sex = labelOf(sexOptions, profile.sex);
  const { height_cm, weight_kg } = profile;
  const [value, unit] = weight_kg !== null ? [formatNumber(weight_kg), 'kg'] : height_cm !== null ? [height_cm, 'cm'] : [];
  return (
    <Tile part="une" onOpen={onOpen}>
      {value === undefined ? <b>{sex}</b> : (
        <>
          <span className="tile__number">{value} <small>{unit}</small></span>
          <small>{[weight_kg !== null && height_cm !== null && `${height_cm} cm`, sex].filter(Boolean).join(', ')}</small>
        </>
      )}
    </Tile>
  );
}

function WeekTile({ profile, onOpen }: SummaryProps) {
  const days = trainingDaysOf(profile);
  return (
    <Tile part="java" onOpen={onOpen}>
      <span className="tile__days" aria-hidden="true">
        {Array.from({ length: 7 }, (_, day) => <i key={day} className={days.includes(day) ? 'is-training' : undefined} />)}
      </span>
      <b>{t('{days_per_week} ditë', { days_per_week: profile.days_per_week })}</b>
      <small>{t('{place}, {minutes}\u00a0min', { place: labelOf(placeOptions, profile.place), minutes: profile.minutes })}</small>
    </Tile>
  );
}

const areaNames = (health: SavedHealth) => health.sore_areas.map((a) => labelOf(soreAreas, a)).join(', ');

function painText(health: SavedHealth | null): string {
  if (!health) return t('Pa përgjigje');
  if (health.sore_areas.length > 2) return t('Dhimbje në {sore_areas} vende', { sore_areas: health.sore_areas.length });
  return health.sore_areas.length > 0 ? t('Dhimbje: {areas}', { areas: areaNames(health).toLowerCase() }) : t('Pa dhimbje');
}

function Facts({ rows }: { rows: [name: string, value: ReactNode][] }) {
  return <dl className="facts">{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
}

interface PartProps {
  profile: Profile;
  reload: () => Promise<void>;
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
      <Field label={t('Emri')} autoComplete="given-name" required maxLength={60} pattern=".*\S.*" value={name} onChange={(e) => setName(e.target.value)} />
      <BodyFields sex={sex} text={text} onSex={setSex} onText={setText} />
      <Field label={t('Viti i lindjes')} inputMode="numeric" autoComplete="bday-year" required maxLength={4} value={birthYear} onChange={(e) => setBirthYear(e.target.value)} />
      {askHealth && (
        <>
          <p><Rich text="<b>Disa pyetje për shëndetin varen nga gjinia.</b> Kontrolloji edhe një herë." /></p>
          <HealthFields sex={sex} value={draft} onChange={(changes) => setDraft((d) => ({ ...d, ...changes }))} />
        </>
      )}
    </EditForm>
  );
}

function GoalForm({ profile, reload, close }: PartProps & { close: () => void }) {
  const userId = useUserId();
  const { sport, goal, target_date, level, trained_lately } = profile;
  const [value, setValue] = useState({ sport, goal, target_date, level, trained_lately });
  const change = (changes: Partial<typeof value>) => setValue((v) => ({ ...v, ...changes }));
  return (
    <EditForm check={() => goalProblem(value)} save={() => updateProfile(userId, value)} {...{ reload, close }}>
      <SportField value={value} onChange={change} />
      <GoalFields value={value} onChange={change} />
    </EditForm>
  );
}

function WeekForm({ profile, reload, close }: PartProps & { close: () => void }) {
  const userId = useUserId();
  const { sport, place, equipment, days_per_week, training_days, minutes } = profile;
  const [value, setValue] = useState({ place, equipment, days_per_week, training_days: training_days && trainingDaysOf(profile), minutes });
  return (
    <EditForm check={() => weekProblem(sport, value)} save={() => updateProfile(userId, { ...value, equipment: homeEquipment(value) })} {...{ reload, close }}>
      <WeekFields sport={sport} split={profile.split} value={value} onChange={(changes) => setValue((v) => ({ ...v, ...changes }))} />
    </EditForm>
  );
}

/** The saved answers first. Changing or deleting them is one more step. */
function Health({ profile, health, reload, close }: PartProps & { health: SavedHealth | null; close: () => void }) {
  const userId = useUserId();
  const [step, setStep] = useState<'answers' | 'form' | 'delete'>('answers');
  const remove = useSubmit(async () => {
    await deleteHealth(userId);
    await reload();
    close();
  });

  if (!health || step === 'form') return <HealthForm {...{ profile, health, reload, close }} />;
  if (step === 'delete') {
    return (
      <>
        <ConfirmBox label={t('Konfirmo fshirjen')} no={t('Jo, mbaji')} yes={remove.busy ? t('Po fshihen…') : t('Po, fshiji')} danger busy={remove.busy} onNo={() => setStep('answers')} onYes={() => remove.submit()}>
          <Rich text="<b>T'i fshijmë përgjigjet për shëndetin?</b> Kjo nuk kthehet mbrapa." />
        </ConfirmBox>
        <FormError message={remove.error} />
      </>
    );
  }
  const yes = healthQuestions.filter((q) => health[q.key]);
  return (
    <>
      <Facts rows={[
        [t('Përgjigje me Po'), yes.length || t('Asnjë')],
        [t('Dhimbje ose lëndim'), areaNames(health) || t('Askund')],
        ...(health.doctor_agreed_on ? [[t('Mjeku u pajtua'), formatDate(health.doctor_agreed_on)] as [string, string]] : []),
      ]} />
      {yes.length > 0 && <ul className="profile__yes">{yes.map((q) => <li key={q.key}>{q.text}</li>)}</ul>}
      <div className="form__buttons">
        <button type="button" className="button button--quiet" onClick={() => setStep('form')}>{t('Ndrysho')}</button>
        <button type="button" className="button button--quiet" onClick={() => setStep('delete')}>{t('Fshi përgjigjet')}</button>
      </div>
    </>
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

/** Clears the answers and opens the questions. What describes the person is handed over, so nobody types it twice. */
function Reset({ profile, close }: { profile: Profile; close: () => void }) {
  const navigate = useNavigate();
  const { busy, error, submit } = useSubmit(async () => {
    const { first_name, sex, birth_year, height_cm, weight_kg } = profile;
    const person: Person = { first_name, sex, birth_year, height_cm, weight_kg };
    await resetAnswers();
    navigate('/fillimi', { replace: true, state: { person } });
  });
  return (
    <>
      <div className="profile__reset-facts">
        <p><Rich text="<b>Fshihen:</b> sporti, qëllimi, ditët, vendi, ndarja, përgjigjet për shëndetin dhe programi i tanishëm." /></p>
        <p><Rich text="<b>Mbeten:</b> kalendari dhe të gjitha stërvitjet e bëra." /> {t('Edhe shënimet për gjumin dhe peshën, dhe rezultatet e testit mbeten.')}</p>
      </div>
      <ConfirmBox label={t('Konfirmo rifillimin')} no={t('Jo, mbaji')} yes={busy ? t('Po fshihen…') : t('Po, fillo nga e para')} danger busy={busy} onNo={close} onYes={() => submit()}>
        <Rich text="<b>T'i fshijmë dhe t'i fillojmë pyetjet nga e para?</b> Kjo nuk kthehet mbrapa." />
      </ConfirmBox>
      <FormError message={error} />
    </>
  );
}

function AccountActions() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const [sent, setSent] = useState(false);
  // Members who only use Google have no password here.
  const hasPassword = user?.app_metadata.providers?.includes('email');

  // Goes through the email, so nobody else can change it on a phone that was left open.
  const password = useSubmit(async () => {
    if (!user?.email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, { redirectTo: linkTo('/fjalekalim-i-ri') });
    if (error) throw error;
    setSent(true);
  });
  const remove = useSubmit(async () => {
    await deleteAccount();
    if (user) keepOpenWorkout(user.id, null);
    navigate('/', { replace: true });
  });

  return (
    <>
      {deleting ? (
        <ConfirmBox label={t('Konfirmo fshirjen')} no={t('Jo, mbaje')} yes={remove.busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={remove.busy} onNo={() => setDeleting(false)} onYes={() => remove.submit()}>
          <Rich text="<b>Ta fshijmë llogarinë dhe të gjitha të dhënat e tua?</b> Kjo nuk kthehet mbrapa." />
        </ConfirmBox>
      ) : (
        <>
          <Facts rows={[['Email', user?.email]]} />
          <div className="form__buttons">
            {hasPassword && !sent && <button type="button" className="button button--quiet" disabled={password.busy} onClick={() => password.submit()}>{password.busy ? t('Po dërgohet…') : t('Ndrysho fjalëkalimin')}</button>}
            <button type="button" className="button button--quiet" onClick={() => setDeleting(true)}>{t('Fshi llogarinë')}</button>
          </div>
          <p className="profile__sent" role="status">{sent && <><Rich text={'Të dërguam një lidhje te <b>{email}</b>. Hape për ta zgjedhur fjalëkalimin e ri. Kërko edhe te "Spam".'} values={{ email: user?.email }} /></>}</p>
        </>
      )}
      <FormError message={remove.error ?? password.error} />
    </>
  );
}
