import type { User } from '@supabase/supabase-js';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { saveHealth, saveProfile, type Account } from '../account/data';
import {
  HEALTH_VERSION, equipmentOptions, goals, healthQuestions, levels, minuteOptions, soreAreas, sports, toSport,
  type HealthQuestion, type Profile, type ProfileAnswers, type SavedHealth, type SoreArea,
} from '../account/options';
import { useSubmit } from '../account/useSubmit';
import { useAccount } from '../account/useAccount';
import { BodyFields } from '../components/BodyFields';
import { Choice } from '../components/Choice';
import { DateField } from '../components/DateField';
import { AgreeToTerms, Checkbox, Field, FormError, FormPage, MultiChoice } from '../components/FormParts';
import { dayOptions, placeOptions } from '../data/plans';
import { bodyText, readBirthYear, readBody } from '../lib/body';
import { todayIso } from '../lib/date';
import { useSportColor } from '../lib/useSportColor';

const steps = ['Rreth teje', 'Java jote', 'Shëndeti yt'];

/** The answers while the form is open. A new member has not chosen a gender yet. */
type ProfileDraft = Omit<ProfileAnswers, 'sex' | 'birth_year'> & { sex: ProfileAnswers['sex'] | null };

const emptyProfile: ProfileDraft = {
  first_name: '', sex: null, height_cm: null, weight_kg: null, sport: null, goal: 'fitness', target_date: null, level: 'beginner', trained_lately: null,
  place: 'home', equipment: [], days_per_week: 3, minutes: 20,
};

/** The goal, week and health questions. Members who come back find their earlier answers. */
export function OnboardingPage() {
  const { account, error } = useAccount();
  if (error) return <FormPage title="Fillimi"><FormError message={error} /></FormPage>;
  if (!account) return <p className="page-status" role="status">Po hapet…</p>;
  return <Questions saved={account} />;
}

const googleFirstName = (user: User | null) => String(user?.user_metadata.full_name ?? '').trim().split(/\s+/)[0].slice(0, 60);

/** Without what the database fills in, which can't be sent back. */
function answersOf({ member_number: _number, program_from: _from, birth_year: _year, ...answers }: Profile): ProfileDraft {
  return answers;
}

/** Questions that changed since the last time stay open, so the member answers them again. */
function savedAnswers(health: SavedHealth | null): Partial<Record<HealthQuestion, boolean>> {
  if (!health) return {};
  const { recent_birth, heart_condition, pregnancy, ...same } = health;
  if (health.questions_version < HEALTH_VERSION) return same;
  return { ...same, heart_condition, pregnancy, recent_birth: recent_birth ?? undefined };
}

function YesNo({ name, legend, value, onChange }: { name: string; legend: string; value: boolean | null | undefined; onChange: (value: boolean) => void }) {
  return (
    <fieldset className="yes-no">
      <legend>{legend}</legend>
      {[true, false].map((answer) => (
        <label key={String(answer)}>
          <input type="radio" name={name} checked={value === answer} onChange={() => onChange(answer)} />
          <span>{answer ? 'Po' : 'Jo'}</span>
        </label>
      ))}
    </fieldset>
  );
}

function Questions({ saved }: { saved: Account }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { state } = useLocation();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<ProfileDraft>(() => {
    const start = saved.profile ? answersOf(saved.profile) : { ...emptyProfile, first_name: googleFirstName(user) };
    // Members without a saved sport chose one on the first page, just now or before signing up.
    return { ...start, sport: start.sport ?? toSport(state?.sport) ?? toSport(user?.user_metadata.sport) };
  });
  useSportColor(profile.sport);
  const [body, setBody] = useState(() => bodyText(saved.profile));
  const [birthYear, setBirthYear] = useState(saved.profile?.birth_year?.toString() ?? '');
  // Members who signed up with Google never saw the sign-up form, so they agree to the terms here.
  const mustAgree = !saved.profile && user?.app_metadata.provider === 'google';
  const [agreed, setAgreed] = useState(false);
  const [answers, setAnswers] = useState<Partial<Record<HealthQuestion, boolean>>>(() => savedAnswers(saved.health));
  const questions = healthQuestions.filter((q) => !('onlyWomen' in q) || profile.sex === 'f');
  const [sore, setSore] = useState<SoreArea[]>(saved.health?.sore_areas ?? []);
  const [incomplete, setIncomplete] = useState<string | null>(null);
  const isNew = useRef(!saved.profile);
  const headingRef = useRef<HTMLParagraphElement>(null);

  const set = <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => setProfile((p) => ({ ...p, [key]: value }));

  const storeProfile = async () => {
    const read = readBody(profile.sex, body);
    const birth_year = readBirthYear(birthYear);
    if ('problem' in read || birth_year === null || !user) return; // The first step does not let anyone past with a problem.
    await saveProfile(user.id, {
      ...profile,
      ...read,
      birth_year,
      first_name: profile.first_name.trim(),
      equipment: profile.place === 'home' ? profile.equipment : [],
    }, isNew.current);
    // A second try after a failed step changes the profile that now exists.
    isNew.current = false;
  };

  const { busy, error, submit } = useSubmit(async () => {
    const complete = Object.fromEntries(healthQuestions.map((q) => [q.key, questions.includes(q) && answers[q.key] === true])) as Record<HealthQuestion, boolean>;
    await storeProfile();
    await saveHealth({ ...complete, questions_version: HEALTH_VERSION, sore_areas: sore });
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
    if (readBirthYear(birthYear) === null) return setIncomplete('Shkruaje vitin e lindjes me katër shifra, për shembull 1990. Trupi365 është për 18 vjeç e lart.');
    if (!profile.sport) return setIncomplete('Zgjidh një sport.');
    if (profile.trained_lately === null) return setIncomplete('Përgjigju nëse je stërvitur rregullisht në 3 muajt e fundit.');
    setIncomplete(null);
    if (step < steps.length - 1) return setStep(step + 1);
    if (questions.some((q) => answers[q.key] === undefined)) return setIncomplete('Përgjigju të gjitha pyetjeve me Po ose Jo.');
    submit();
  };

  return (
    <FormPage title={steps[step]}>
      <p className="muted" ref={headingRef} tabIndex={-1}>Hapi {step + 1} nga {steps.length}</p>
      <div className="step-bars" aria-hidden="true">{steps.map((name, i) => <span key={name} className={i <= step ? 'is-done' : undefined} />)}</div>
      <form className="form" onSubmit={next}>
        {step === 0 && (
          <>
            <Field label="Si të quajnë?" autoComplete="given-name" required maxLength={60} pattern=".*\S.*" value={profile.first_name} onChange={(e) => set('first_name', e.target.value)} />
            <BodyFields sex={profile.sex} text={body} onSex={(v) => set('sex', v)} onText={setBody} />
            <Field label="Viti i lindjes" inputMode="numeric" autoComplete="bday-year" required maxLength={4} value={birthYear} onChange={(e) => setBirthYear(e.target.value)} />
            <Choice label="Cili është sporti yt?" options={sports} value={profile.sport} onChange={(v) => set('sport', v)} />
            <Choice label="Çfarë dëshiron më shumë?" options={goals} value={profile.goal} onChange={(v) => set('goal', v)} />
            <DateField label="Deri kur? (nëse ke një datë)" min={todayIso()} value={profile.target_date} onChange={(v) => set('target_date', v)} />
            <Choice label="Sa përvojë ke?" options={levels} value={profile.level} onChange={(v) => set('level', v)} />
            <YesNo name="trained_lately" legend="A je stërvitur rregullisht në 3 muajt e fundit? (të paktën 30 minuta, 3 ditë në javë)" value={profile.trained_lately} onChange={(v) => set('trained_lately', v)} />
            {mustAgree && <AgreeToTerms checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />}
          </>
        )}
        {step === 1 && (
          <>
            <Choice label="Ku stërvitesh?" options={placeOptions} value={profile.place} onChange={(v) => set('place', v)} />
            {profile.place === 'home' && (
              <MultiChoice label="Çfarë ke në shtëpi?" hint="Nëse nuk ke asgjë, lëre bosh." options={equipmentOptions} values={profile.equipment} onChange={(v) => set('equipment', v)} />
            )}
            <Choice label="Sa ditë në javë?" options={dayOptions} value={profile.days_per_week} onChange={(v) => set('days_per_week', v)} />
            <Choice label="Sa minuta ke në ditë?" options={minuteOptions} value={profile.minutes} onChange={(v) => set('minutes', v)} />
          </>
        )}
        {step === 2 && (
          <>
            <p>Anëtarët e tjerë nuk i shohin dot këto përgjigje. Na duhen për të të thënë nëse duhet të flasësh me mjekun para se të fillosh, dhe për t'i hequr nga programi ushtrimet që ngarkojnë pjesët ku ke dhimbje.</p>
            {questions.map((q) => (
              <YesNo key={q.key} name={q.key} legend={q.text} value={answers[q.key]} onChange={(value) => setAnswers((a) => ({ ...a, [q.key]: value }))} />
            ))}
            <MultiChoice label="Ku ke dhimbje ose lëndim?" hint="Nëse askund, lëre bosh." options={soreAreas} values={sore} onChange={setSore} />
            <Checkbox required>Pajtohem që Trupi365 t'i ruajë këto të dhëna për shëndetin tim dhe t'i përdorë për programin tim. Mund t'i fshij kur të dua. <Link to="/privatesia" target="_blank">Lexo më shumë</Link></Checkbox>
          </>
        )}
        <FormError message={incomplete ?? error ?? skip.error} />
        <div className="form__buttons">
          {step > 0 && <button type="button" className="button button--quiet button--big" onClick={() => setStep(step - 1)}>Mbrapa</button>}
          <button className="button button--accent button--big" disabled={busy}>{step < steps.length - 1 ? 'Vazhdo' : busy ? 'Po ruhet…' : 'Ruaje dhe shiko javën'}</button>
          {step === 2 && !saved.health && <button type="button" className="button button--quiet button--big" disabled={skip.busy} onClick={() => skip.submit()}>Vazhdo pa u përgjigjur</button>}
        </div>
      </form>
    </FormPage>
  );
}
