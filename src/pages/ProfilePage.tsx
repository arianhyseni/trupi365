import { useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { deleteHealth, resetAnswers, saveHealth, updateProfile } from '../account/data';
import { goals, labelOf, levels, soreAreas, sports, type Person, type Profile, type SavedHealth, type Sport } from '../account/options';
import { turnOffSecondStep, useSecondStep } from '../account/secondStep';
import { supabase } from '../account/supabase';
import { useAccount } from '../account/useAccount';
import { useUserId } from '../account/useUserId';
import { useSignOut } from '../account/useSignOut';
import { readConnection, useWatchConsent } from '../account/watch';
import { useSubmit } from '../account/useSubmit';
import plate from '../assets/bar/plate.webp';
import { Choice, unitOptions, sexOptions } from '../components/Choice';
import { ConfirmBox } from '../components/ConfirmBox';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { EditForm } from '../components/EditForm';
import { FormError } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { HealthFields, goalProblem, healthAnswers, healthDraft, healthProblem, questionsFor, homeEquipment, weekProblem } from '../components/ProfileFields';
import { Face } from '../components/Face';
import { ConnectPhone } from '../components/SecondStep';
import { ReminderForm, reminderText } from '../components/Reminders';
import { WatchForm } from '../components/WatchForm';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { SportPicker } from '../components/SportPicker';
import { BodyStep, ExperienceStep, GoalStep, PlaceStep, WeekStep, YouStep, goalLines, placePictures } from '../components/StartSteps';
import { avatarAgeOf, avatarAges, avatarsFor } from '../data/avatars';
import { placeOptions } from '../data/plans';
import { linkTo } from '../i18n/address';
import { sportLooks } from '../data/sportLooks';
import { inApp } from '../lib/app';
import { BIRTH_YEAR_PROBLEM, bodyText, readBirthYear, readBody } from '../lib/body';
import { formatDate } from '../lib/date';
import { formatNumber } from '../lib/text';
import { trainingDaysOf } from '../lib/trainingDays';
import { keepUnit, useUnit } from '../lib/units';
import { useRoom, type Room } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';
import { Rich } from '../components/Rich';

type Part = 'une' | 'foto' | 'trupi' | 'sporti' | 'qellimi' | 'pervoja' | 'vendi' | 'java' | 'shendeti' | 'llogaria' | 'dyhapa' | 'njesia' | 'kujtesa' | 'ora' | 'rifillimi';

/** The window of each part: the question on top, and the background of its topic. */
const windows: Record<Part, { title: string; room: Room; className?: string }> = {
  une: { title: t('Rreth teje'), room: 'you', className: 'sheet--part' },
  foto: { title: t('Zgjidh foton tënde'), room: 'you', className: 'sheet--part sheet--tall sheet--two' },
  trupi: { title: t('Trupi'), room: 'body', className: 'sheet--part sheet--tall sheet--two' },
  sporti: { title: t('Zgjidh sportin tënd'), room: 'account', className: 'sheet--sports' },
  qellimi: { title: t('Çfarë dëshiron më shumë?'), room: 'goal', className: 'sheet--part sheet--tall sheet--two' },
  pervoja: { title: t('Sa përvojë ke?'), room: 'experience', className: 'sheet--part sheet--tall' },
  vendi: { title: t('Ku stërvitesh?'), room: 'place', className: 'sheet--part sheet--tall' },
  java: { title: t('Cilat ditë ke?'), room: 'week', className: 'sheet--part sheet--tall sheet--two' },
  shendeti: { title: t('Shëndeti'), room: 'health', className: 'sheet--part' },
  llogaria: { title: t('Llogaria'), room: 'account' },
  dyhapa: { title: t('Hyrja në dy hapa'), room: 'account' },
  njesia: { title: t('Peshat'), room: 'account' },
  kujtesa: { title: t('Kujtesa për stërvitje'), room: 'account' },
  ora: { title: t('Ora jote'), room: 'account' },
  rifillimi: { title: t('Fillo nga e para'), room: 'account' },
};

/** Everything the member told us, with the account itself. Each square has the color of its topic and opens its own part. */
export function ProfilePage() {
  const { account, error, reload } = useAccount({ remembered: true });
  // Other pages link to a #part, which opens at once.
  const linked = useLocation().hash.slice(1);
  const [open, setOpen] = useState<Part | null>(linked in windows ? (linked as Part) : null);
  // The page takes the color of a sport while the member looks at it on the wheel.
  const [picked, setPicked] = useState<Sport | null>(null);
  useSportColor(picked ?? account?.profile?.sport);
  useRoom('account');
  const unit = useUnit();
  const { user } = useAuth();
  const secondStep = useSecondStep();
  const watch = useWatchConsent();
  if (error) return <LoadProblem title={t('Profili im')} message={error} />;
  if (!account) return <p className="page-status" role="status">{t('Po hapet…')}</p>;

  const { profile, health } = account;
  if (!profile) return <Navigate to="/fillimi" replace />;
  const close = () => { setOpen(null); setPicked(null); };
  const part = { profile, reload, close };
  return (
    <section className="profile gutter">
      <title>{t('Profili im, Trupi365')}</title>
      <h1 className="visually-hidden">{t('Profili im')}</h1>
      <div className="profile__top">
        <button type="button" className="profile__photo" aria-label={t('Zgjidh foton tënde')} aria-haspopup="dialog" onClick={() => setOpen('foto')}>
          <Face avatar={profile.avatar} name={profile.first_name} />
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5h3.5L9 6h6l1.5 2.5H20V18H4Z" /><circle cx="12" cy="13" r="3" /></svg>
        </button>
        <button type="button" className="profile__person" aria-haspopup="dialog" onClick={() => setOpen('une')}>
          <span><b>{profile.first_name}</b><small>{[labelOf(sexOptions, profile.sex), profile.birth_year].filter(Boolean).join(', ')}</small><u>{t('Ndrysho')}</u></span>
        </button>
        <SignOutButton />
      </div>
      <Tiles profile={profile} health={health} onOpen={setOpen} />
      <ul className="profile__rows">
        <li>
          <Link to="/mesazhet">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 3.5v-3.5H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z" /></svg>
            {t('Na shkruaj')}
          </Link>
        </li>
        <li>
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen('llogaria')}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="3" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
            {t('Hyrja dhe fjalëkalimi')}
          </button>
        </li>
        <li>
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen('dyhapa')}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 5 6v5.5c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6Z" /><path d="m9 11.8 2.2 2.2 4-4.2" /></svg>
            {t('Hyrja në dy hapa')}{secondStep.on !== null && `: ${(secondStep.on ? t('Ndezur') : t('Fikur')).toLowerCase()}`}
          </button>
        </li>
        {inApp && user && (
          <li>
            <button type="button" aria-haspopup="dialog" onClick={() => setOpen('kujtesa')}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15ZM10 20.5h4" /></svg>
              {t('Kujtesa për stërvitje')}: {reminderText(user.id)}
            </button>
          </li>
        )}
        {/* The website can't reach a watch, but what came from one can be deleted here too. */}
        {(inApp || watch.agreed) && user && (
          <li>
            <button type="button" aria-haspopup="dialog" disabled={watch.agreed === null} onClick={() => setOpen('ora')}>
              <Icon name="watch" />
              {t('Ora jote')}{inApp && `: ${(readConnection(user.id) ? t('E lidhur') : t('E palidhur')).toLowerCase()}`}
            </button>
          </li>
        )}
        <li>
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen('njesia')}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10" /></svg>
            {t('Peshat')}: {unit}
          </button>
        </li>
        <li>
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen('rifillimi')}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4v4.5H9" /></svg>
            {t('Fillo nga e para')}
          </button>
        </li>
      </ul>
      {open && (
        <Sheet key={open} {...windows[open]} keepOpen onClose={close}>
          {open === 'une' && <PersonForm {...part} health={health} />}
          {open === 'foto' && <PhotoForm {...part} />}
          {open === 'trupi' && <BodyForm {...part} />}
          {open === 'sporti' && <SportForm {...part} sport={picked ?? profile.sport ?? 'fitness'} onPick={setPicked} />}
          {open === 'qellimi' && <GoalForm {...part} />}
          {open === 'pervoja' && <ExperienceForm {...part} />}
          {open === 'vendi' && <PlaceForm {...part} />}
          {open === 'java' && <WeekForm {...part} />}
          {open === 'shendeti' && <Health {...part} health={health} />}
          {open === 'llogaria' && <AccountActions />}
          {open === 'dyhapa' && <SecondStepPart {...secondStep} />}
          {open === 'njesia' && <div className="part-choice"><Choice label={t('Peshat e ushtrimeve')} options={unitOptions} value={unit} onChange={keepUnit} /><p className="muted">{t('Pesha e trupit mbetet në kilogramë. Zgjedhja vlen në këtë pajisje.')}</p></div>}
          {open === 'kujtesa' && <ReminderForm close={close} />}
          {open === 'ora' && watch.agreed !== null && <WatchForm agreed={watch.agreed} reload={watch.reload} close={close} />}
          {open === 'rifillimi' && <Reset {...{ profile, close }} />}
        </Sheet>
      )}
    </section>
  );
}

function SignOutButton() {
  const { busy, error, signOut } = useSignOut();
  return (
    <>
      <button type="button" className="button button--quiet" disabled={busy} onClick={() => signOut()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h3M15 8l4 4-4 4M19 12H9" /></svg>
        {t('Dil')}
      </button>
      <FormError message={error} />
    </>
  );
}

interface TileProps {
  part: Part;
  name: string;
  /** The drawing of the topic, behind the text. */
  art: ReactNode;
  onOpen: (part: Part) => void;
  children: ReactNode;
}

const Tile = ({ part, name, art, onOpen, children }: TileProps) => (
  <button type="button" className={`tile tile--${part}`} data-room={windows[part].room} aria-haspopup="dialog" onClick={() => onOpen(part)}>
    {art}
    <span className="tile__name">{name}</span>
    <span className="tile__value">{children}</span>
  </button>
);

function Tiles({ profile, health, onOpen }: { profile: Profile; health: SavedHealth | null } & Pick<TileProps, 'onOpen'>) {
  const { sport, goal, target_date, level, place, minutes, height_cm, weight_kg } = profile;
  const look = sport && sportLooks[sport];
  const days = trainingDaysOf(profile);
  const { way, end } = goalLines[goal];
  const cm = height_cm === null ? null : `${formatNumber(height_cm)} cm`;
  const kg = weight_kg === null ? null : `${formatNumber(weight_kg)} kg`;
  return (
    <div className="tiles">
      <Tile part="sporti" name={t('Sporti')} onOpen={onOpen} art={look && <img src={look.alone} alt="" width="560" height="560" />}>
        <b>{sport ? (look?.shortName ?? labelOf(sports, sport)) : t('Zgjidh sportin')}</b>
      </Tile>
      <Tile
        part="qellimi" name={t('Qëllimi yt')} onOpen={onOpen}
        art={<svg viewBox="20 0 336 340" preserveAspectRatio="none" aria-hidden="true"><path className="tile__area" d={`${way}V340H20Z`} /><path d={way} /><path className="tile__end" d={`M354 ${end}V340`} /></svg>}
      >
        <b>{labelOf(goals, goal)}</b>
        {target_date && <small>{formatDate(target_date)}</small>}
      </Tile>
      <Tile
        part="java" name={t('Ditët')} onOpen={onOpen}
        art={<span className="tile__days" aria-hidden="true">{Array.from({ length: 7 }, (_, day) => <i key={day} className={days.includes(day) ? 'is-training' : undefined} />)}</span>}
      >
        <b>{t('{days_per_week} ditë', { days_per_week: profile.days_per_week })}</b>
        <small>{t('{minutes} min', { minutes })}</small>
      </Tile>
      <Tile part="vendi" name={t('Vendi')} onOpen={onOpen} art={placePictures[place] && <img src={placePictures[place]} alt="" width="780" height="483" />}>
        <b>{labelOf(placeOptions, place)}</b>
      </Tile>
      <Tile part="pervoja" name={t('Përvoja')} onOpen={onOpen} art={<span className="tile__plates" aria-hidden="true">{levels.slice(0, levels.findIndex((l) => l.value === level) + 1).map((l) => <img key={l.value} src={plate} alt="" width="304" height="384" />)}</span>}>
        <b>{labelOf(levels, level)}</b>
      </Tile>
      <Tile part="trupi" name={t('Trupi')} onOpen={onOpen} art={<span className="tile__tape" aria-hidden="true" />}>
        {kg ?? cm ? <b>{kg ?? cm}</b> : <small>{t('Pa përgjigje')}</small>}
        {kg && cm && <small>{cm}</small>}
      </Tile>
      <Tile part="shendeti" name={t('Shëndeti')} onOpen={onOpen} art={<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z" /></svg>}>
        <b>{painText(health)}</b>
      </Tile>
    </div>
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
  close: () => void;
}

/** One question of the sign-up again, with the saved answer. */
const PartForm = ({ room, children, ...form }: { room: Room | 'photo' } & Omit<Parameters<typeof EditForm>[0], 'className'>) => (
  <EditForm {...form} className="part"><div className={`part__body questions__body--${room}`}>{children}</div></EditForm>
);

function PersonForm({ profile, health, reload, close }: PartProps & { health: SavedHealth | null }) {
  const userId = useUserId();
  const [value, setValue] = useState({ first_name: profile.first_name, sex: profile.sex });
  const [birthYear, setBirthYear] = useState(profile.birth_year?.toString() ?? '');
  const [draft, setDraft] = useState(() => healthDraft(health, profile.sex));
  const { sex } = value;
  // Some health questions depend on the gender, so saved answers are checked again when it changes.
  const askHealth = health !== null && sex !== profile.sex;

  const [healthOpen, setHealthOpen] = useState(false);

  const check = () => {
    if (readBirthYear(birthYear) === null) return BIRTH_YEAR_PROBLEM;
    if (!askHealth) return null;
    if (healthOpen) return healthProblem(draft, questionsFor(sex));
    setHealthOpen(true);
    return '';
  };
  const save = async () => {
    // Health goes first: if the second step fails, the member is never left with a gender whose questions were not asked.
    if (askHealth) await saveHealth(healthAnswers(draft, sex));
    await updateProfile(userId, { sex, first_name: value.first_name.trim(), birth_year: readBirthYear(birthYear) });
  };

  return (
    <PartForm room={healthOpen ? 'health' : 'you'} {...{ check, save, reload, close }}>
      {healthOpen
        ? (
          <>
            <p><Rich text="<b>Disa pyetje për shëndetin varen nga gjinia.</b> Kontrolloji edhe një herë." /></p>
            <HealthFields sex={sex} value={draft} onChange={(changes) => setDraft((d) => ({ ...d, ...changes }))} />
          </>
        )
        : <YouStep value={value} onChange={({ first_name, sex }) => setValue((v) => ({ first_name: first_name ?? v.first_name, sex: sex ?? v.sex }))} birthYear={birthYear} onBirthYear={setBirthYear} />}
    </PartForm>
  );
}

/** A large look at the picture, with five for each age, and the first letter for who wants none. */
function PhotoForm({ profile, reload, close }: PartProps) {
  const userId = useUserId();
  const [avatar, setAvatar] = useState(profile.avatar);
  const [age, setAge] = useState(() => avatarAgeOf(profile.avatar, profile.birth_year));
  return (
    <PartForm room="photo" check={() => null} save={() => updateProfile(userId, { avatar })} {...{ reload, close }}>
      <div className="photo__now" key={avatar}><Face avatar={avatar} name={profile.first_name} /></div>
      <div className="photo__pick">
        <Choice label={t('Mosha')} hideLabel options={avatarAges} value={age} onChange={setAge} />
        <div className="photo__faces" role="group" aria-label={t('Fotot')}>
          {[...avatarsFor(profile.sex, age), null].map((choice, i) => (
            <button key={choice} type="button" aria-label={choice ? t('Fotoja {n}', { n: i + 1 }) : t('Pa foto')} aria-pressed={choice === avatar} onClick={() => setAvatar(choice)}>
              <Face avatar={choice} name={profile.first_name} />
            </button>
          ))}
        </div>
      </div>
    </PartForm>
  );
}

function BodyForm({ profile, reload, close }: PartProps) {
  const userId = useUserId();
  const [text, setText] = useState(() => bodyText(profile));
  const read = readBody(profile.sex, text);
  return (
    <PartForm
      room="body" {...{ reload, close }} check={() => ('problem' in read ? read.problem : null)}
      save={async () => { if (!('problem' in read)) await updateProfile(userId, { height_cm: read.height_cm, weight_kg: read.weight_kg }); }}
    >
      <BodyStep text={text} onText={setText} />
    </PartForm>
  );
}

/** The wheel of the first page. */
function SportForm({ sport, onPick, reload, close }: Omit<PartProps, 'profile'> & { sport: Sport; onPick: (sport: Sport) => void }) {
  const userId = useUserId();
  const { busy, error, submit } = useSubmit(async () => {
    await updateProfile(userId, { sport });
    await reload();
    close();
  });
  return (
    <SportPicker sport={sport} onChange={onPick}>
      <FormError message={error} />
      <button type="button" className="button button--accent button--big" disabled={busy} onClick={() => submit()}>{busy ? t('Po ruhet…') : t('Ruaj')}</button>
    </SportPicker>
  );
}

function GoalForm({ profile, reload, close }: PartProps) {
  const userId = useUserId();
  const [value, setValue] = useState({ goal: profile.goal, target_date: profile.target_date });
  return (
    <PartForm room="goal" check={() => null} save={() => updateProfile(userId, value)} {...{ reload, close }}>
      <GoalStep value={value} onChange={(changes) => setValue((v) => ({ ...v, ...changes }))} />
    </PartForm>
  );
}

function ExperienceForm({ profile, reload, close }: PartProps) {
  const userId = useUserId();
  const [value, setValue] = useState({ level: profile.level, trained_lately: profile.trained_lately });
  return (
    <PartForm room="experience" check={() => goalProblem({ ...profile, ...value, sport: profile.sport ?? 'fitness' })} save={() => updateProfile(userId, value)} {...{ reload, close }}>
      <ExperienceStep value={value} onChange={(changes) => setValue((v) => ({ ...v, ...changes }))} />
    </PartForm>
  );
}

function PlaceForm({ profile, reload, close }: PartProps) {
  const userId = useUserId();
  const [value, setValue] = useState({ place: profile.place, equipment: profile.equipment });
  return (
    <PartForm room="place" check={() => null} save={() => updateProfile(userId, { ...value, equipment: homeEquipment(value) })} {...{ reload, close }}>
      <PlaceStep value={value} onChange={(changes) => setValue((v) => ({ ...v, ...changes }))} />
    </PartForm>
  );
}

function WeekForm({ profile, reload, close }: PartProps) {
  const userId = useUserId();
  const { sport, days_per_week, training_days, minutes } = profile;
  const [value, setValue] = useState({ days_per_week, training_days: training_days && trainingDaysOf(profile), minutes });
  return (
    <PartForm room="week" check={() => weekProblem(sport, value)} save={() => updateProfile(userId, value)} {...{ reload, close }}>
      <WeekStep sport={sport} split={profile.split} value={value} onChange={(changes) => setValue((v) => ({ ...v, ...changes }))} />
    </PartForm>
  );
}

/** The saved answers first. Changing or deleting them is one more step. */
function Health({ profile, health, reload, close }: PartProps & { health: SavedHealth | null }) {
  const userId = useUserId();
  const [step, setStep] = useState<'form' | 'delete'>('form');
  const remove = useSubmit(async () => {
    await deleteHealth(userId);
    await reload();
    close();
  });

  if (step === 'delete') {
    return (
      <div className="part">
        <ConfirmBox label={t('Konfirmo fshirjen')} no={t('Jo, mbaji')} yes={remove.busy ? t('Po fshihen…') : t('Po, fshiji')} danger busy={remove.busy} onNo={() => setStep('form')} onYes={() => remove.submit()}>
          <Rich text="<b>T'i fshijmë përgjigjet për shëndetin?</b> Kjo nuk kthehet mbrapa." />
        </ConfirmBox>
        <FormError message={remove.error} />
      </div>
    );
  }
  return <HealthForm {...{ profile, health, reload, close }} onDelete={() => setStep('delete')} />;
}

function HealthForm({ profile, health, reload, close, onDelete }: PartProps & { health: SavedHealth | null; onDelete: () => void }) {
  const [draft, setDraft] = useState(() => healthDraft(health, profile.sex));
  return (
    <PartForm room="health" check={() => healthProblem(draft, questionsFor(profile.sex))} save={() => saveHealth(healthAnswers(draft, profile.sex))} {...{ reload, close }}>
      <HealthFields sex={profile.sex} value={draft} onChange={(changes) => setDraft((d) => ({ ...d, ...changes }))} />
      {health && (
        <p className="health-saved">
          {health.doctor_agreed_on && <span>{t('Mjeku u pajtua')}: {formatDate(health.doctor_agreed_on)}</span>}
          <button type="button" className="button button--quiet button--small" onClick={onDelete}>{t('Fshi përgjigjet')}</button>
        </p>
      )}
    </PartForm>
  );
}

/** Clears the answers and opens the questions. What describes the person is handed over, so nobody types it twice. */
function Reset({ profile, close }: { profile: Profile; close: () => void }) {
  const navigate = useNavigate();
  const { busy, error, submit } = useSubmit(async () => {
    const { first_name, avatar, sex, birth_year, height_cm, weight_kg } = profile;
    const person: Person = { first_name, avatar, sex, birth_year, height_cm, weight_kg };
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

/** Turns the code from the phone at sign-in on or off. */
function SecondStepPart({ on, error, reload }: ReturnType<typeof useSecondStep>) {
  const [asking, setAsking] = useState(false);
  const off = useSubmit(async () => {
    await turnOffSecondStep();
    await reload();
    setAsking(false);
  });
  if (on === null) return error ? <><FormError message={error} /><button type="button" className="button button--quiet" onClick={reload}>{t('Provo përsëri')}</button></> : <p role="status">{t('Po hapet…')}</p>;
  if (!on) {
    return (
      <div className="second-step-part">
        <ConnectPhone onDone={reload}>
          <p>{t('Pas fjalëkalimit ose Google, faqja kërkon edhe një kod nga telefoni yt. Kush ta merr fjalëkalimin, nuk hyn dot.')}</p>
        </ConnectPhone>
      </div>
    );
  }
  return (
    <div className="second-step-part">
      {asking ? (
        <ConfirmBox label={t('Fik hyrjen në dy hapa')} no={t('Jo, mbaje')} yes={off.busy ? t('Po fiket…') : t('Po, fike')} danger busy={off.busy} onNo={() => setAsking(false)} onYes={() => off.submit()}>
          <Rich text="<b>Ta fikim hapin e dytë?</b> Do të hysh përsëri pa kod nga telefoni." />
        </ConfirmBox>
      ) : (
        <>
          <p role="status"><Rich text="<b>Është ndezur.</b> Sa herë që hyn, të kërkojmë kodin nga telefoni. Në pajisjet e tjera duhet të hysh përsëri." /></p>
          <p className="muted">{t('Po ndërron telefon? Fike këtu dhe ndize përsëri me telefonin e ri, para se ta heqësh të vjetrin.')}</p>
          <div className="form__buttons"><button type="button" className="button button--quiet" onClick={() => setAsking(true)}>{t('Fike')}</button></div>
        </>
      )}
      <FormError message={off.error} />
    </div>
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

  return (
    <>
      {deleting && user ? (
        <ConfirmDelete userId={user.id} onNo={() => setDeleting(false)} onDeleted={() => navigate('/', { replace: true })} />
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
      <FormError message={password.error} />
    </>
  );
}
