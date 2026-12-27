import type { User } from '@supabase/supabase-js';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { saveHealth, saveProfile, type Account } from '../account/data';
import { toSport, type Person, type Profile, type ProfileAnswers } from '../account/options';
import { useSubmit } from '../account/useSubmit';
import { useAccount } from '../account/useAccount';
import { BodyFields } from '../components/BodyFields';
import { AgreeToTerms, Field, FormError, FormPage } from '../components/FormParts';
import { GoalFields, HealthFields, SportLine, WeekFields, goalProblem, healthAnswers, healthDraft, healthProblem, homeEquipment, weekProblem } from '../components/ProfileFields';
import { BIRTH_YEAR_PROBLEM, birthYearsFor, bodyText, readBirthYear, readBody } from '../lib/body';
import { toAge } from '../data/ageLooks';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';

const steps = [t('Rreth teje'), t('Java jote'), t('Shëndeti yt')];

/** The answers while the form is open. A new member has not chosen a gender yet. */
type ProfileDraft = Omit<ProfileAnswers, 'sex' | 'birth_year'> & { sex: ProfileAnswers['sex'] | null };

const emptyProfile: ProfileDraft = {
  first_name: '', sex: null, height_cm: null, weight_kg: null, sport: null, goal: 'fitness', target_date: null, target_weight_kg: null, level: 'beginner', trained_lately: null,
  place: 'home', equipment: [], days_per_week: 3, training_days: null, split: null, minutes: 20, push_start: null,
};

/** The goal, week and health questions. Members who come back find their earlier answers. */
export function OnboardingPage() {
  const { account, error } = useAccount();
  if (error) return <FormPage title={t('Fillimi')}><FormError message={error} /></FormPage>;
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
  const [profile, setProfile] = useState<ProfileDraft>(() => {
    if (person) return { ...emptyProfile, first_name: person.first_name, sex: person.sex };
    const start = saved.profile ? answersOf(saved.profile) : { ...emptyProfile, first_name: googleFirstName(user) };
    // Members without a saved sport chose one on the first page, just now or before signing up.
    return { ...start, sport: start.sport ?? toSport(state?.sport) ?? toSport(user?.user_metadata.sport) };
  });
  useSportColor(profile.sport);
  const [body, setBody] = useState(() => bodyText(saved.profile ?? person ?? null));
  // New members chose an age on the first page, just now or before signing up. It is only a first guess at the year.
  const [ageGuess] = useState(() => {
    const age = saved.profile || person || !user ? null : toAge(state?.age) ?? toAge(user.user_metadata.age);
    if (age === null) return null;
    const [year, other] = birthYearsFor(age, new Date(user!.created_at));
    return { age, year: String(year), other };
  });
  const [birthYear, setBirthYear] = useState((saved.profile ?? person)?.birth_year?.toString() ?? ageGuess?.year ?? '');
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
    if ('problem' in read || birth_year === null || !user) return; // The first step does not let anyone past with a problem.
    await saveProfile(user.id, {
      ...profile,
      ...read,
      birth_year,
      first_name: profile.first_name.trim(),
      equipment: homeEquipment(profile),
    }, isNew.current);
    // A second try after a failed step changes the profile that now exists.
    isNew.current = false;
  };

  const { busy, error, submit } = useSubmit(async () => {
    await storeProfile();
    await saveHealth(healthAnswers(health, profile.sex));
    navigate('/java-ime', { replace: true });
  });

  // Health answers need free consent, so the week also works without them.
  const skip = useSubmit(async () => {
    await storeProfile();
    navigate('/java-ime', { replace: true });
  });

  // Moves the reader to the top of each new step.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    window.scrollTo({ top: 0, behavior: 'instant' });
    headingRef.current?.focus();
  }, [step]);

  const next = (event: FormEvent) => {
    event.preventDefault();
    const read = readBody(profile.sex, body);
    if ('problem' in read) return setIncomplete(read.problem);
    const problem = readBirthYear(birthYear) === null ? BIRTH_YEAR_PROBLEM : goalProblem(profile) ?? (step > 0 ? weekProblem(profile.sport, profile) : null);
    if (problem) return setIncomplete(problem);
    setIncomplete(null);
    if (step < steps.length - 1) return setStep(step + 1);
    const unanswered = healthProblem(health, profile.sex);
    if (unanswered) return setIncomplete(unanswered);
    submit();
  };

  return (
    <FormPage title={steps[step]}>
      <p className="muted" ref={headingRef} tabIndex={-1}>{t('Hapi {n} nga {count}', { n: step + 1, count: steps.length })}</p>
      <div className="step-bars" aria-hidden="true">{steps.map((name, i) => <span key={name} className={i <= step ? 'is-done' : undefined} />)}</div>
      <form className="form" onSubmit={next}>
        {step === 0 && (
          <>
            <Field label={t('Si të quajnë?')} autoComplete="given-name" required maxLength={60} pattern=".*\S.*" value={profile.first_name} onChange={(e) => change({ first_name: e.target.value })} />
            <BodyFields sex={profile.sex} text={body} onSex={(sex) => change({ sex })} onText={setBody} />
            <Field label={t('Viti i lindjes')} hint={ageGuess && birthYear === ageGuess.year ? t('E plotësuam nga mosha që zgjedhe, {age} vjeç. Nëse ke lindur në vitin {other}, ndërroje.', ageGuess) : undefined} inputMode="numeric" autoComplete="bday-year" required maxLength={4} value={birthYear} onChange={(e) => setBirthYear(e.target.value)} />
            <SportLine value={profile} onChange={change} />
            <GoalFields value={profile} onChange={change} />
            {mustAgree && <AgreeToTerms checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />}
          </>
        )}
        {step === 1 && <WeekFields sport={profile.sport} value={profile} onChange={change} />}
        {step === 2 && <HealthFields sex={profile.sex} value={health} onChange={(changes) => setHealth((h) => ({ ...h, ...changes }))} />}
        <FormError message={incomplete ?? error ?? skip.error} />
        <div className="form__buttons">
          {step > 0 && <button type="button" className="button button--quiet button--big" onClick={() => setStep(step - 1)}>{t('Mbrapa')}</button>}
          <button className="button button--accent button--big" disabled={busy}>{step < steps.length - 1 ? t('Vazhdo') : busy ? t('Po ruhet…') : t('Ruaje dhe shiko javën')}</button>
          {step === 2 && !saved.health && <button type="button" className="button button--quiet button--big" disabled={skip.busy} onClick={() => skip.submit()}>{t('Vazhdo pa u përgjigjur')}</button>}
        </div>
      </form>
    </FormPage>
  );
}
