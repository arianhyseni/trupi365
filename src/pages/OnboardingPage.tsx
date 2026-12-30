import type { User } from '@supabase/supabase-js';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { saveHealth, saveProfile, type Account } from '../account/data';
import { toSport, type Person, type Profile, type ProfileAnswers } from '../account/options';
import { useSubmit } from '../account/useSubmit';
import { useAccount } from '../account/useAccount';
import { AgreeToTerms, FormError } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { SportLine, goalProblem, healthAnswers, healthDraft, healthProblem, homeEquipment, questionsIn, weekProblem, type HealthPart } from '../components/ProfileFields';
import { BodyStep, ExperienceStep, GoalStep, HealthStep, PlaceStep, WeekStep, YouStep } from '../components/StartSteps';
import { BIRTH_YEAR_PROBLEM, likelyBirthYear, bodyText, readBirthYear, readBody } from '../lib/body';
import { toAge } from '../data/ageLooks';
import { useRoom, type Room } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';
import '../questions.css';

/** One topic at a time. Each has its own background, and the title of the browser tab. */
const steps: { room: Room; title: string; part?: HealthPart }[] = [
  { room: 'you', title: t('Rreth teje') },
  { room: 'body', title: t('Rreth teje') },
  { room: 'goal', title: t('Çfarë dëshiron më shumë?') },
  { room: 'experience', title: t('Sa përvojë ke?') },
  { room: 'place', title: t('Ku stërvitesh?') },
  { room: 'week', title: t('Cilat ditë ke?') },
  { room: 'health', title: t('Shëndeti yt'), part: 'first' },
  { room: 'health', title: t('Shëndeti yt'), part: 'second' },
  { room: 'health', title: t('Shëndeti yt'), part: 'sore' },
];

/** The answers while the form is open. What makes the program starts empty, so nobody gets one they did not choose. */
type MustChoose = 'sex' | 'goal' | 'level' | 'place';
type ProfileDraft = Omit<ProfileAnswers, MustChoose | 'birth_year'> & { [K in MustChoose]: ProfileAnswers[K] | null };

const emptyProfile: ProfileDraft = {
  first_name: '', avatar: null, sex: null, height_cm: null, weight_kg: null, sport: null, goal: null, target_date: null, target_weight_kg: null, level: null, trained_lately: null,
  place: null, equipment: [], days_per_week: 3, training_days: null, split: null, minutes: 20, jumps: false, program_edits: [], push_start: null,
};

/** The goal, week and health questions. Members who come back find their earlier answers. */
export function OnboardingPage() {
  const { account, error } = useAccount();
  if (error) return <LoadProblem title={t('Fillimi')} message={error} />;
  if (!account) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  return <Questions saved={account} />;
}

const googleFirstName = (user: User | null) => String(user?.user_metadata.full_name ?? '').trim().split(/\s+/)[0].slice(0, 60);

/** Without what the database fills in, which can't be sent back. */
function answersOf({ member_number: _number, program_from: _from, birth_year: _year, ...answers }: Profile): ProfileDraft {
  return answers;
}

function Questions({ saved }: { saved: Account }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { state } = useLocation();
  // Members who start again keep what describes them. Nothing from their sign-up is filled in for them.
  const person: Person | undefined = saved.profile ? undefined : state?.person;
  const [step, setStep] = useState(0);
  const { room, title, part } = steps[step];
  useRoom(room);
  const [profile, setProfile] = useState<ProfileDraft>(() => {
    if (person) return { ...emptyProfile, first_name: person.first_name, avatar: person.avatar ?? null, sex: person.sex };
    const start = saved.profile ? answersOf(saved.profile) : { ...emptyProfile, first_name: googleFirstName(user) };
    // Members without a saved sport chose one on the first page, just now or before signing up.
    return { ...start, sport: start.sport ?? toSport(state?.sport) ?? toSport(user?.user_metadata.sport) };
  });
  useSportColor(profile.sport);
  const [body, setBody] = useState(() => bodyText(saved.profile ?? person ?? null));
  // New members chose an age on the first page, just now or before signing up. It is only a first guess at the year.
  const [age] = useState(() => (saved.profile || person || !user ? null : toAge(state?.age) ?? toAge(user.user_metadata.age)));
  const [birthYear, setBirthYear] = useState(() => ((saved.profile ?? person)?.birth_year ?? (age === null ? '' : likelyBirthYear(age, new Date(user!.created_at)))).toString());
  // Members who signed up with Google never saw the sign-up form, so they agree to the terms here.
  const mustAgree = !saved.profile && !person && user?.app_metadata.provider === 'google';
  const [agreed, setAgreed] = useState(false);
  const [health, setHealth] = useState(() => healthDraft(saved.health, saved.profile?.sex));
  const [incomplete, setIncomplete] = useState<string | null>(null);
  const isNew = useRef(!saved.profile);
  const headingRef = useRef<HTMLParagraphElement>(null);

  const change = (changes: Partial<ProfileDraft>) => setProfile((p) => ({ ...p, ...changes }));

  const storeProfile = async () => {
    const read = readBody(profile.sex, body);
    const birth_year = readBirthYear(birthYear);
    const { goal, level, place } = profile;
    if ('problem' in read || birth_year === null || !goal || !level || !place || !user) return; // No step lets anyone past with a problem.
    await saveProfile(user.id, {
      ...profile,
      ...read,
      birth_year,
      first_name: profile.first_name.trim(),
      goal, level, place,
      equipment: homeEquipment({ place, equipment: profile.equipment }),
    }, isNew.current);
    // A second try after a failed step changes the profile that now exists.
    isNew.current = false;
  };

  const { busy, error, submit } = useSubmit(async () => {
    await storeProfile();
    await saveHealth(healthAnswers(health, profile.sex));
    navigate('/fillimi/programi', { replace: true });
  });

  // Health answers need free consent, so the week also works without them.
  const skip = useSubmit(async () => {
    await storeProfile();
    navigate('/fillimi/programi', { replace: true });
  });

  // Moves the reader to the top of each new step.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    window.scrollTo({ top: 0, behavior: 'instant' });
    headingRef.current?.focus();
  }, [step]);

  /** What still has to be answered on this step. */
  const problemHere = (): string | null => {
    if (room === 'you') return !profile.sex ? t('Zgjidh gjininë.') : readBirthYear(birthYear) === null ? BIRTH_YEAR_PROBLEM : !profile.sport ? t('Zgjidh një sport.') : null;
    if (room === 'body') {
      const read = readBody(profile.sex, body);
      return 'problem' in read ? read.problem : null;
    }
    if (room === 'goal') return profile.goal ? null : t('Zgjidh çfarë dëshiron më shumë.');
    if (room === 'experience') return goalProblem(profile);
    if (room === 'place') return profile.place ? null : t('Zgjidh ku stërvitesh.');
    if (room === 'week') return weekProblem(profile.sport, profile);
    return part ? healthProblem(health, questionsIn(part, profile.sex)) : null;
  };

  // A message goes away once the member answers.
  useEffect(() => setIncomplete(null), [profile, body, birthYear, health]);

  const goTo = (next: number) => {
    setIncomplete(null);
    setStep(next);
  };
  const next = (event: FormEvent) => {
    event.preventDefault();
    const problem = problemHere();
    if (problem) return setIncomplete(problem);
    if (step < steps.length - 1) return goTo(step + 1);
    setIncomplete(null);
    submit();
  };

  return (
    <section className="questions">
      <title>{`${title}, Trupi365`}</title>
      <div className="questions__light" key={room} aria-hidden="true" />
      <form className="questions__form" onSubmit={next}>
        <div className="step-bars" aria-hidden="true">{steps.map((_, i) => <span key={i} className={i <= step ? 'is-done' : undefined} />)}</div>
        <p className="visually-hidden" ref={headingRef} tabIndex={-1}>{t('Hapi {n} nga {count}', { n: step + 1, count: steps.length })}</p>
        <div className={`questions__body questions__body--${room}`} key={step}>
          {room === 'you' && <YouStep value={profile} onChange={change} birthYear={birthYear} onBirthYear={setBirthYear} age={age} />}
          {room === 'you' && <SportLine value={profile} onChange={change} />}
          {room === 'you' && mustAgree && <AgreeToTerms checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />}
          {room === 'body' && <BodyStep text={body} onText={setBody} />}
          {room === 'goal' && <GoalStep value={profile} onChange={change} />}
          {room === 'experience' && <ExperienceStep value={profile} onChange={change} />}
          {room === 'place' && <PlaceStep value={profile} onChange={change} />}
          {room === 'week' && <WeekStep sport={profile.sport} value={profile} onChange={change} />}
          {room === 'health' && <HealthStep sex={profile.sex} part={part} value={health} onChange={(changes) => setHealth((h) => ({ ...h, ...changes }))} />}
        </div>
        {/* The buttons stay in one place on every step. */}
        <div className="questions__foot">
          <FormError message={incomplete ?? error ?? skip.error} />
          <div className="form__buttons">
            {step > 0 && <button type="button" className="button button--quiet button--big" onClick={() => goTo(step - 1)}>{t('Mbrapa')}</button>}
            {step === 0 && saved.profile && <Link className="button button--quiet button--big" to="/java-ime">{t('Mbyll')}</Link>}
            {room === 'body' && <button type="button" className="button button--quiet button--big" onClick={() => { setBody(bodyText(null)); goTo(step + 1); }}>{t('Kalo')}</button>}
            {part && !saved.health && <button type="button" className="button button--quiet button--big" disabled={skip.busy} onClick={() => skip.submit()}>{t('Kalo')}</button>}
            <button className="button button--accent button--big" disabled={busy}>{step < steps.length - 1 ? t('Vazhdo') : busy ? t('Po ruhet…') : t('Ruaje dhe shiko programin')}</button>
          </div>
        </div>
      </form>
    </section>
  );
}
