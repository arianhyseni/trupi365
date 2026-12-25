import type { User } from '@supabase/supabase-js';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { saveHealth, saveProfile, type Account } from '../account/data';
import {
  equipmentOptions, goals, healthQuestions, levels, minuteOptions, soreAreas, sports, toSport,
  type HealthQuestion, type Profile, type SoreArea,
} from '../account/options';
import { useSubmit } from '../account/useSubmit';
import { useAccount } from '../account/useAccount';
import { Choice, sexOptions } from '../components/Choice';
import { DateField } from '../components/DateField';
import { AgreeToTerms, Checkbox, Field, FormError, FormPage, MultiChoice } from '../components/FormParts';
import { dayOptions, placeOptions } from '../data/plans';
import { parseHeight, parseWeight } from '../lib/body';
import { todayIso } from '../lib/date';
import { formatNumber } from '../lib/text';
import { useSportColor } from '../lib/useSportColor';

const steps = ['Rreth teje', 'Java jote', 'Shëndeti yt'];

/** The answers while the form is open. A new member has not chosen a gender yet. */
type ProfileDraft = Omit<Profile, 'sex'> & { sex: Profile['sex'] | null };

const emptyProfile: ProfileDraft = {
  first_name: '', sex: null, height_cm: null, weight_kg: null, sport: null, goal: 'fitness', target_date: null, level: 'beginner',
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

function Questions({ saved }: { saved: Account }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { state } = useLocation();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<ProfileDraft>(() => {
    const start = saved.profile ?? { ...emptyProfile, first_name: googleFirstName(user) };
    // Members without a saved sport chose one on the first page, just now or before signing up.
    return { ...start, sport: start.sport ?? toSport(state?.sport) ?? toSport(user?.user_metadata.sport) };
  });
  useSportColor(profile.sport);
  const [height, setHeight] = useState(saved.profile?.height_cm?.toString() ?? '');
  const [weight, setWeight] = useState(saved.profile?.weight_kg == null ? '' : formatNumber(saved.profile.weight_kg));
  // Members who signed up with Google never saw the sign-up form, so they agree to the terms here.
  const mustAgree = !saved.profile && user?.app_metadata.provider === 'google';
  const [agreed, setAgreed] = useState(false);
  const [answers, setAnswers] = useState<Partial<Record<HealthQuestion, boolean>>>(saved.health ?? {});
  const [sore, setSore] = useState<SoreArea[]>(saved.health?.sore_areas ?? []);
  const [incomplete, setIncomplete] = useState<string | null>(null);
  const headingRef = useRef<HTMLParagraphElement>(null);

  const set = <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => setProfile((p) => ({ ...p, [key]: value }));

  const storeProfile = async () => {
    const { sex } = profile;
    if (!sex) return; // The first step does not let anyone past without it.
    await saveProfile({
      ...profile,
      sex,
      first_name: profile.first_name.trim(),
      height_cm: parseHeight(height),
      weight_kg: parseWeight(weight),
      equipment: profile.place === 'home' ? profile.equipment : [],
    });
  };

  const { busy, error, submit } = useSubmit(async () => {
    const complete = Object.fromEntries(healthQuestions.map((q) => [q.key, answers[q.key] === true])) as Record<HealthQuestion, boolean>;
    await storeProfile();
    await saveHealth({ ...complete, sore_areas: sore });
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
    if (!profile.sex) return setIncomplete('Zgjidh gjininë.');
    if (height.trim() && parseHeight(height) === null) return setIncomplete('Shkruaje gjatësinë në centimetra, për shembull 172.');
    if (weight.trim() && parseWeight(weight) === null) return setIncomplete('Shkruaje peshën në kilogramë, për shembull 68,5.');
    if (!profile.sport) return setIncomplete('Zgjidh një sport.');
    setIncomplete(null);
    if (step < steps.length - 1) return setStep(step + 1);
    if (healthQuestions.some((q) => answers[q.key] === undefined)) return setIncomplete('Përgjigju të gjitha pyetjeve me Po ose Jo.');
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
            <Choice label="Gjinia" options={sexOptions} value={profile.sex} onChange={(v) => set('sex', v)} />
            <div>
              <div className="field-pair">
                <Field label="Gjatësia (cm)" inputMode="decimal" autoComplete="off" maxLength={6} aria-describedby="body-hint" value={height} onChange={(e) => setHeight(e.target.value)} />
                <Field label="Pesha (kg)" inputMode="decimal" autoComplete="off" maxLength={6} aria-describedby="body-hint" value={weight} onChange={(e) => setWeight(e.target.value)} />
              </div>
              <small id="body-hint">Mund t'i lësh bosh. I ruajmë për ta përshtatur programin tënd më vonë.</small>
            </div>
            <Choice label="Cili është sporti yt?" options={sports} value={profile.sport} onChange={(v) => set('sport', v)} />
            <Choice label="Çfarë dëshiron më shumë?" options={goals} value={profile.goal} onChange={(v) => set('goal', v)} />
            <DateField label="Deri kur? (nëse ke një datë)" min={todayIso()} value={profile.target_date} onChange={(v) => set('target_date', v)} />
            <Choice label="Sa përvojë ke?" options={levels} value={profile.level} onChange={(v) => set('level', v)} />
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
            {healthQuestions.map((q) => (
              <fieldset key={q.key} className="yes-no">
                <legend>{q.text}</legend>
                {[true, false].map((value) => (
                  <label key={String(value)}>
                    <input type="radio" name={q.key} checked={answers[q.key] === value} onChange={() => setAnswers((a) => ({ ...a, [q.key]: value }))} />
                    <span>{value ? 'Po' : 'Jo'}</span>
                  </label>
                ))}
              </fieldset>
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
