import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { updateProfile, type Account } from '../account/data';
import { hasFitnessProgram, type Profile } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { useUserId } from '../account/useUserId';
import { useWorkouts } from '../account/workouts';
import { FormError } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { ChangeStep, JumpStep, ProgramStep, SplitStep } from '../components/ProgramSteps';
import { todayIso } from '../lib/date';
import { splitChoices } from '../lib/program';
import type { Training } from '../lib/progress';
import { siteWeek } from '../lib/siteWeek';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';
import '../questions.css';
import '../program-steps.css';

type Step = 'choose' | 'program' | 'change';

/** After the questions: how the days are split, what the program is, and whether the member likes it. */
export function YourProgramPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  useSportColor(account?.profile?.sport);
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={t('Programi yt')} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const { profile, health, own } = account;
  if (!profile) return <Navigate to="/fillimi" replace />;
  const training = { today: todayIso(), workouts: history.workouts };
  // "Java ime" says why there is no program, and shows the one the member made.
  if (own?.in_use || siteWeek(profile, health, training)?.status !== 'ready') return <Navigate to="/java-ime" replace />;
  return <Steps {...{ profile, health, training }} />;
}

type Answers = Pick<Profile, 'split' | 'jumps' | 'program_edits'>;

function Steps({ profile: saved, health, training }: Pick<Account, 'health'> & { profile: Profile; training: Training }) {
  const navigate = useNavigate();
  const userId = useUserId();
  useRoom('program');
  /** From "Java ime", the member only changes the exercises. */
  const onlyChange = useLocation().state?.step === 'change';
  const [answers, setAnswers] = useState<Answers>({ split: saved.split, jumps: saved.jumps, program_edits: saved.program_edits });
  /** What the database has, so nothing is sent twice. */
  const kept = useRef(answers);
  const profile = { ...saved, ...answers };
  const splits = hasFitnessProgram(profile.sport) ? splitChoices(profile, health, training) : [];
  const week = siteWeek(profile, health, training);
  const canChoose = splits.length > 1 || (week?.status === 'ready' && week.canJump);
  const steps: Step[] = onlyChange ? ['change'] : [...(canChoose ? ['choose' as const] : []), 'program', 'change'];
  const [at, setAt] = useState(0);
  const step = steps[at];

  const headingRef = useRef<HTMLParagraphElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    window.scrollTo({ top: 0, behavior: 'instant' });
    headingRef.current?.focus();
  }, [at]);

  const { busy, error, submit } = useSubmit(async () => {
    if (answers !== kept.current) {
      await updateProfile(userId, answers);
      kept.current = answers;
    }
    if (at < steps.length - 1) setAt(at + 1);
    else navigate('/java-ime', { replace: true });
  });

  // The page only opens with a program, and none of these answers takes it away.
  if (week?.status !== 'ready') return <Navigate to="/java-ime" replace />;
  const change = (part: Partial<Answers>) => setAnswers((before) => ({ ...before, ...part }));
  const member = { profile, health, training };
  const next = onlyChange ? t('Ruaj') : step === 'choose' ? t('Shiko programin') : step === 'program' ? t('Shiko ushtrimet') : t('Po, më pëlqen');
  return (
    <section className="questions program-steps">
      <title>{t('Programi yt, Trupi365')}</title>
      <div className="questions__light" aria-hidden="true" />
      <div className="questions__form">
        {steps.length > 1 && <div className="step-bars" aria-hidden="true">{steps.map((s, i) => <span key={s} className={i <= at ? 'is-done' : undefined} />)}</div>}
        <p className="visually-hidden" ref={headingRef} tabIndex={-1}>{t('Hapi {n} nga {count}', { n: at + 1, count: steps.length })}</p>
        <div className={`questions__body ${step}-step`} key={step}>
          {step === 'choose' && (week.split
            ? <SplitStep {...member} choices={splits} current={week.split} onSplit={(split) => change({ split })} />
            : <JumpStep jumps={answers.jumps} onJumps={(jumps) => change({ jumps })} />)}
          {step === 'program' && <ProgramStep {...member} week={week} />}
          {step === 'change' && <ChangeStep {...member} week={week} onEdits={(program_edits) => change({ program_edits })} />}
        </div>
        <div className="questions__foot">
          <FormError message={error} />
          <div className="form__buttons">
            {at > 0 && <button type="button" className="button button--quiet button--big" onClick={() => setAt(at - 1)}>{t('Mbrapa')}</button>}
            {onlyChange && <button type="button" className="button button--quiet button--big" onClick={() => navigate('/java-ime')}>{t('Anulo')}</button>}
            <button type="button" className="button button--accent button--big" disabled={busy} onClick={() => submit()}>{busy ? t('Po ruhet…') : next}</button>
          </div>
        </div>
      </div>
    </section>
  );
}
