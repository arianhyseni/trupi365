import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { saveMemberExercise } from '../account/memberExercises';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { Choice } from '../components/Choice';
import { ConfirmBox } from '../components/ConfirmBox';
import { ExerciseStill } from '../components/ExerciseStill';
import { Checkbox, Field, FormError, MultiChoice } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { More } from '../components/More';
import { Poster } from '../components/Poster';
import { Rich } from '../components/Rich';
import { pages } from '../data/pages';
import { sportLooks } from '../data/sportLooks';
import { MOST_HELPING, MOST_MAIN, memberExercise, memberExercises, newExerciseId, type MemberExercise } from '../data/memberExercises';
import { muscleNames, type Muscle } from '../data/muscles';
import { useSportColor } from '../lib/useSportColor';
import { mayTrain } from '../lib/week';
import { offerUndo } from '../account/undo';
import { toast } from '../lib/toast';
import { t } from '../i18n';

const kinds = [{ value: 'weight', label: t('Peshë dhe përsëritje') }, { value: 'reps', label: t('Përsëritje') }, { value: 'time', label: t('Kohë') }] as const;
const tools = [{ value: 'dumbbell', label: t('Pesha dore') }, { value: 'barbell', label: t('Shtangë') }, { value: 'machine', label: t('Pajisje ose kabllo') }] as const;
const muscles = (Object.keys(muscleNames) as Muscle[]).map((value) => ({ value, label: muscleNames[value] }));
const namesOf = (list: Muscle[]) => list.map((m) => muscleNames[m]).join(', ');

export function MyExercisesPage() {
  const { account, error } = useAccount();
  useSportColor(account?.profile?.sport);
  if (error) return <LoadProblem title={t('Ushtrimet e mia')} message={error} />;
  if (!account) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (!account.profile) return <Navigate to="/fillimi" replace />;
  if (!mayTrain(account.health)) return <Navigate to="/java-ime" replace />;
  return <MyExercises />;
}

const blank = (): MemberExercise => ({ id: newExerciseId(), name: '', kind: 'weight', tool: 'dumbbell', per_side: false, main: [], helping: [], hidden: false });

/** The exercises that the member added, and a form for one of them. */
function MyExercises() {
  const { state } = useLocation() as { state: { back?: string } | null };
  const navigate = useNavigate();
  const back = state?.back;
  const [open, setOpen] = useState<MemberExercise | null>(() => (back ? blank() : null));
  const all = memberExercises();
  const saved = () => (back ? navigate(back) : setOpen(null));
  return (
    <section className="my-exercises">
      <title>{t('{name}, Trupi365', { name: t('Ushtrimet e mia') })}</title>
      <Poster title={t('Ushtrimet e mia')} image={sportLooks.fitness.alone} size={[230, 380]} back={pages.own}>
        <p>{t('Vetëm ti i sheh. I gjen kur shton ushtrime.')}</p>
      </Poster>
      <div className="week-part">
        {open ? <ExerciseForm key={open.id} exercise={open} onSaved={saved} onCancel={() => (back ? navigate(back) : setOpen(null))} /> : (
          <>
            {all.length === 0 && <p>{t('Këtu ruhen ushtrimet që nuk i gjen te lista jonë.')}</p>}
            <ul className="my-exercises__list">
              {all.map((e) => (
                <li key={e.id}>
                  <ExerciseStill id={e.id} />
                  <span><b>{e.name}</b><small>{namesOf(e.main)}</small></span>
                  <button type="button" className="button button--quiet button--small" aria-label={t('Ndrysho: {name}', { name: e.name })} onClick={() => setOpen(e)}>{t('Ndrysho')}</button>
                </li>
              ))}
            </ul>
            <button type="button" className="button button--accent button--big" onClick={() => setOpen(blank())}>{t('Krijo ushtrim')}</button>
          </>
        )}
      </div>
    </section>
  );
}

function ExerciseForm({ exercise, onSaved, onCancel }: { exercise: MemberExercise; onSaved: () => void; onCancel: () => void }) {
  const [now, setNow] = useState(exercise);
  const [problem, setProblem] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const { name, kind, tool, per_side, main, helping } = now;
  const isOld = memberExercise(exercise.id) !== undefined;
  const change = (part: Partial<MemberExercise>) => { setNow({ ...now, ...part }); setProblem(null); };
  const save = useSubmit(async () => { await saveMemberExercise({ ...now, name: name.trim(), tool: kind === 'weight' ? tool ?? 'dumbbell' : null }); onSaved(); toast({ look: 'saved', title: t('U ruajt'), text: name.trim() }); });
  const remove = useSubmit(async () => { await saveMemberExercise({ ...exercise, hidden: true }); onSaved(); offerUndo(t('U hoq nga lista'), exercise.name, () => saveMemberExercise(exercise)); });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) return setProblem(t('Shkruaj emrin e ushtrimit.'));
    if (!main.length) return setProblem(t('Zgjidh së paku një muskul kryesor.'));
    if (memberExercises().some((e) => e.id !== exercise.id && e.name.toLowerCase() === name.trim().toLowerCase())) return setProblem(t('E ke tashmë një ushtrim me këtë emër.'));
    void save.submit();
  };
  return (
    <form className="card form" onSubmit={submit}>
      <Field label={t('Emri i ushtrimit')} value={name} maxLength={60} autoComplete="off" onChange={(e) => change({ name: e.target.value })} />
      {/* The results of the workouts so far belong to the kind it had. */}
      {!isOld && <Choice label={t('Çfarë shënon?')} options={kinds} value={kind} onChange={(value) => change({ kind: value })} />}
      {kind === 'weight' && <Choice label={t('Me çfarë?')} options={tools} value={tool} onChange={(value) => change({ tool: value })} />}
      <Checkbox checked={per_side} onChange={(e) => change({ per_side: e.target.checked })}>{t('Bëhet veç për çdo anë')}</Checkbox>
      <MultiChoice label={t('Muskujt kryesorë')} hint={t('deri në {most}', { most: MOST_MAIN })} options={muscles} values={main} onChange={(values) => change({ main: values.slice(-MOST_MAIN), helping: helping.filter((m) => !values.includes(m)) })} />
      <div className="folds"><More title={helping.length ? `${t('Muskujt që ndihmojnë')}: ${namesOf(helping)}` : t('Muskujt që ndihmojnë')}><MultiChoice label={t('Muskujt që ndihmojnë')} hint={t('deri në {most}', { most: MOST_HELPING })} options={muscles.filter((m) => !main.includes(m.value))} values={helping} onChange={(values) => change({ helping: values.slice(-MOST_HELPING) })} /></More></div>
      <p className="muted">{t('Këtë ushtrim nuk e kemi kontrolluar ne. Bëje vetëm nëse e njeh mirë teknikën, dhe ndalo nëse dhemb.')}</p>
      <FormError message={problem ?? save.error ?? remove.error} />
      {asking ? (
        <ConfirmBox label={t('Hiqe nga lista')} no={t('Jo, mbaje')} yes={remove.busy ? t('Po ruhet…') : t('Hiqe')} busy={remove.busy} onNo={() => setAsking(false)} onYes={() => remove.submit()}>
          <Rich text="<b>Ta heqim nga lista?</b> Programet dhe stërvitjet që e kanë, e mbajnë." />
        </ConfirmBox>
      ) : (
        <div className="form__buttons">
          {isOld && <button type="button" className="button button--quiet" onClick={() => setAsking(true)}>{t('Hiqe nga lista')}</button>}
          <button type="button" className="button button--quiet" onClick={onCancel}>{t('Anulo')}</button>
          <button className="button button--accent" disabled={save.busy}>{save.busy ? t('Po ruhet…') : t('Ruaj')}</button>
        </div>
      )}
    </form>
  );
}
