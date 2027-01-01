import { useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';
import program from '../assets/objects/program.webp';
import { Poster } from '../components/Poster';
import { pages } from '../data/pages';
import { deleteProgramWithUndo, nowTraining, saveMax, saveOwnProgram, trainWith } from '../account/data';
import { errorMessage } from '../account/messages';
import { keepOwnDraft, readOwnDraft, type OwnDraft } from '../account/ownDraft';
import type { Profile, SavedHealth } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { useUserId } from '../account/useUserId';
import { useWorkouts } from '../account/workouts';
import { AddExercises } from '../components/AddExercises';
import { ConfirmBox } from '../components/ConfirmBox';
import { ExerciseName } from '../components/ExerciseName';
import { FormError } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { MuscleSets } from '../components/MuscleSets';
import { ExerciseStill } from '../components/ExerciseStill';
import { DoseSheet, NameSheet } from '../components/OwnSheets';
import { padIcons } from '../components/Pad';
import { PlanCard, ProgramNameSheet, RuleSheet } from '../components/PlanSheets';
import { Sheet } from '../components/Sheet';
import { SupersetSheet } from '../components/WorkoutTools';
import { Mark, ProgramReview, Seal, verdictTitle } from '../components/ProgramReview';
import { Rich } from '../components/Rich';
import { isCardio } from '../data/ownExtras';
import { shortWeekdays, weekdays } from '../data/plans';
import { todayIso } from '../lib/date';
import { partnersOf, withoutLonely } from '../lib/superset';
import { hasRepeats, infoOf, isPerSide, loggingOf, mayAdd, minutesOf, moveDay, muscleWork, ownDose, ownLimits, ownMinutes, ownName, programName, suggestedDose, withMinutes, withSameNames, type OwnDay, type OwnExercise, type OwnProgram } from '../lib/ownProgram';
import { ruleText } from '../lib/ownRules';
import { stageOf, type Stage } from '../lib/program';
import { checks, missingMuscles, reviewOwn } from '../lib/review';
import { useSportColor } from '../lib/useSportColor';
import { mayTrain } from '../lib/week';
import { toast } from '../lib/toast';
import { t } from '../i18n';

/** The address of a program that is not saved yet. */
export const NEW_PROGRAM = 'i-ri';
const empty: OwnDraft = { name: '', folder: '', days: [], plan: null, started_on: null };

export function OwnProgramPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  const { id } = useParams();
  useSportColor(account?.profile?.sport);
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={t('Programi im')} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const { profile, health, programs, maxes } = account;
  if (!profile) return <Navigate to="/fillimi" replace />;
  if (!mayTrain(health)) return <Navigate to="/java-ime" replace />;
  const saved = programs.find((p) => p.id === id);
  if (!saved && id !== NEW_PROGRAM) return <Navigate to="/programi-im" replace />;
  return <Builder key={id} {...{ profile, health, programs, maxes }} saved={saved ?? null} stage={stageOf(profile, health, { today: todayIso(), workouts: history.workouts })} />;
}

/** The folders the member already has, by name. */
export const foldersOf = (programs: OwnProgram[]) => [...new Set(programs.map((p) => p.folder).filter(Boolean))].sort((a, b) => a.localeCompare(b));

const showReview = () => document.getElementById('review')?.scrollIntoView({ block: 'start' });

interface Props {
  profile: Profile;
  health: SavedHealth | null;
  /** Null for a new one. */
  saved: OwnProgram | null;
  programs: OwnProgram[];
  maxes: Record<string, number>;
  stage: Stage;
}

function Builder({ profile, health, saved, programs, stage, ...props }: Props) {
  const userId = useUserId();
  const navigate = useNavigate();
  const id = saved?.id ?? null;
  const { state } = useLocation() as { state: { template?: Partial<OwnDraft> } | null };
  // A template is only the start of a new program. Changes that were already made to it come first.
  const [kept] = useState(() => readOwnDraft(userId, id));
  const [draft, setDraft] = useState<OwnDraft>(() => kept ?? saved ?? { ...empty, ...state?.template });
  const { days, plan } = draft;
  const [changed, setChanged] = useState(kept !== null);
  const [maxes, setMaxes] = useState(props.maxes);
  const [maxError, setMaxError] = useState<string | null>(null);
  const [day, setDay] = useState(() => (days.length ? Math.min(...days.map((d) => d.day)) : 0));
  const [open, setOpen] = useState<'add' | 'name' | 'program' | { dose: string } | { rule: string } | { superset: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [nothing, setNothing] = useState(false);
  /** The new program that was just saved, until the member says whether to use it now. */
  const [made, setMade] = useState<string | null>(null);
  /** Asks once more before saving a program with a serious remark. */
  const [asking, setAsking] = useState(false);
  /** The program before the last fix. */
  const [before, setBefore] = useState<OwnDay[] | null>(null);
  const close = () => setOpen(null);

  const keep = (part: Partial<OwnDraft>) => {
    const next = { ...draft, ...part };
    setDraft(next);
    setChanged(true);
    keepOwnDraft(userId, id, { name: next.name, folder: next.folder, days: next.days, plan: next.plan, started_on: next.started_on });
  };
  const change = (next: OwnDay[]) => {
    const filled = next.filter((d) => d.exercises.length);
    keep({ days: plan?.turns ? withSameNames(filled, days) : filled });
    setNothing(false);
    setAsking(false);
    setBefore(null);
  };
  const fix = (next: OwnDay[]) => {
    change(next);
    setBefore(days);
  };
  const workout = days.find((d) => d.day === day);
  const exercises = workout?.exercises ?? [];
  const setExercises = (next: OwnExercise[]) =>
    change(workout ? days.map((d) => (d === workout ? { ...d, exercises: withoutLonely(next) } : d)) : [...days, { day, name: '', exercises: next }]);

  const leave = (to = '/programi-im') => {
    keepOwnDraft(userId, id, null);
    navigate(to);
  };
  const save = useSubmit(async () => {
    const began = draft.started_on;
    const sorted = [...days].sort((a, b) => a.day - b.day);
    // The weeks count from now when a program in use gets its first plan.
    const started_on = saved?.in_use && plan?.phases.length && (!began || !saved.plan?.phases.length) ? todayIso() : began;
    const savedId = await saveOwnProgram(id, { name: draft.name, folder: draft.folder, days: sorted, plan, started_on });
    keepOwnDraft(userId, id, null);
    if (saved) toast({ look: 'saved', title: t('Programi u ruajt'), text: programName(draft) });
    if (saved) return leave(saved.in_use ? '/java-ime' : undefined);
    if (programs.some((p) => p.in_use)) return setMade(savedId);
    await trainWith(savedId);
    leave('/java-ime');
    nowTraining(programName(draft));
  });
  const use = useSubmit(async () => {
    await trainWith(made);
    navigate('/java-ime');
    nowTraining(programName(draft));
  });
  const remove = useSubmit(async () => {
    await deleteProgramWithUndo(saved!);
    leave();
  });

  const dosed = typeof open === 'object' && open && 'dose' in open ? exercises.find((e) => e.id === open.dose) : undefined;
  const ruled = typeof open === 'object' && open && 'rule' in open ? exercises.find((e) => e.id === open.rule) : undefined;
  /** A maximum belongs to the member, not to this program, so it is saved as soon as its window closes. */
  const closeRule = () => {
    close();
    if (!ruled || maxes[ruled.id] === props.maxes[ruled.id]) return;
    setMaxError(null);
    saveMax(ruled.id, maxes[ruled.id] ?? null).catch((e) => setMaxError(errorMessage(e)));
  };
  const remarks = useMemo(() => (days.length ? reviewOwn(days, stage, health, profile.split) : null), [days, stage, health, profile.split]);
  const serious = remarks?.some((r) => r.severity === 'high') ?? false;
  const week = days.flatMap((d) => d.exercises).map(muscleWork);

  return (
    <section className="own">
      <title>{t('{name}, Trupi365', { name: programName(draft) })}</title>
      <Poster title={programName(draft)} image={program} size={[300, 620]} out={[90, -40]} back={pages.own}>
        <p>{days.length ? t('{count} ditë', { count: days.length }) : t('Zgjidh ditën dhe shto ushtrime')}{draft.folder && ` · ${draft.folder}`}</p>
        <button type="button" className="button button--quiet own__rename" aria-haspopup="dialog" onClick={() => setOpen('program')}><svg viewBox="0 0 48 48" aria-hidden="true"><path d={padIcons.pen} /></svg>{t('Emri dhe dosja')}</button>
      </Poster>
      <div className="week-part">
        <div className="week week--days" role="group" aria-label={t('Zgjidh ditën')}>
          {weekdays.map((name, i) => {
            const own = days.find((d) => d.day === i);
            return (
              <button key={name} type="button" className={own && 'is-training'} aria-pressed={day === i} aria-label={`${name}, ${own ? ownName(own) : t('Pushim')}`} onClick={() => setDay(i)}>{shortWeekdays[i]}</button>
            );
          })}
        </div>

        <div className="own__columns">
          <div className="card">
            <div className="own__top">
              <div>
                <h2>{workout ? ownName(workout) : weekdays[day]}</h2>
                <p className="muted">{workout ? t('{day}, rreth {minutes} minuta, bashkë me ngrohjen', { day: weekdays[day], minutes: ownMinutes(exercises) }) : t('Pushim')}</p>
              </div>
              {workout && <button type="button" className="button button--quiet" aria-haspopup="dialog" onClick={() => setOpen('name')}>{t('Emri dhe dita')}</button>}
            </div>
            <ul className="own__rows">
              {exercises.map((e) => {
                const remark = remarks?.find((r) => r.exercises?.includes(e.id) && (r.day === undefined || r.day === day));
                const name = infoOf(e.id).name;
                const cardio = isCardio(e.id);
                const count = cardio ? minutesOf(e) : e.sets;
                const [least, most] = cardio ? ownLimits.minutes : ownLimits.sets;
                const setCount = (n: number) => setExercises(exercises.map((x) => (x === e ? (cardio ? withMinutes(e, n) : { ...e, sets: n }) : x)));
                return (
                  <li key={e.id}>
                    <ExerciseStill id={e.id} />
                    <span>
                      <b><ExerciseName id={e.id} name={name} /></b>
                      {e.superset !== undefined && <small className="own__with">{t('Superseri me {names}.', { names: partnersOf(exercises, e).map((o) => infoOf(o.id).name).join(', ') })}</small>}
                      {remark && <span className={`own__flag is-${remark.severity}`}><Mark kind={remark.severity} />{mayAdd(e.id, stage, health) ? checks[remark.check] : t('Nuk i përshtatet përgjigjeve të tua për shëndetin')}</span>}
                    </span>
                    <span className="own__sets">
                      <button type="button" aria-label={cardio ? t('{name}, një minutë më pak', { name }) : t('{name}, një seri më pak', { name })} disabled={count <= least} onClick={() => setCount(count - 1)}>−</button>
                      <button type="button" className="own__dose" aria-haspopup="dialog" onClick={() => setOpen({ dose: e.id })}>
                        {ownDose(e)}
                        <small>{cardio ? t('pa ndalesë') : t(isPerSide(e.id) ? 'për çdo anë, pushim {rest} s' : 'pushim {rest} s', { rest: e.rest })}</small>
                        {e.rule && <small className="own__rule">{ruleText(e.rule, loggingOf(e.id).kind === 'weight')}</small>}
                        <span className="visually-hidden">{t('Ndrysho')}: {name}</span>
                      </button>
                      <button type="button" aria-label={cardio ? t('{name}, një minutë më shumë', { name }) : t('{name}, një seri më shumë', { name })} disabled={count >= most} onClick={() => setCount(count + 1)}>+</button>
                    </span>
                  </li>
                );
              })}
            </ul>
            <button type="button" className="button button--quiet own__add" aria-haspopup="dialog" onClick={() => setOpen('add')}>{t('Shto ushtrime')}</button>
          </div>
          <div className="own__side">
            {days.length > 0 && <PlanCard plan={plan} stage={stage} repeats={hasRepeats(days)} percents={days.some((d) => d.exercises.some((e) => e.rule?.kind === 'percent'))} onChange={(next) => keep({ plan: next })} />}
            <ProgramReview remarks={remarks} onFix={fix} onUndo={before ? () => change(before) : undefined} />
            {days.length > 0 && <div className="card"><MuscleSets exercises={week} pointOut={false} /></div>}
          </div>
        </div>

        <div className="own__save">
          {asking && remarks ? (
            <ConfirmBox label={t('Ruaj programin')} no={t('Shih vërejtjet')} yes={save.busy ? t('Po ruhet…') : t('Ruaje gjithsesi')} busy={save.busy} onNo={() => { setAsking(false); showReview(); }} onYes={() => save.submit()}>
              <b>{t('Ka vërejtje të lartë.')}</b> {remarks[0].title}.
            </ConfirmBox>
          ) : (
            <>
              <button type="button" className="own__verdict" onClick={showReview}>
                <Seal remarks={remarks} small />
                <span>{remarks ? verdictTitle(remarks) : t('Vlerësimi')}{remarks && <small>{remarks.length ? t('{count} vërejtje', { count: remarks.length }) : t('Nota A')}</small>}</span>
              </button>
              <button type="button" className="button button--accent button--big" disabled={save.busy} onClick={() => (!days.length ? setNothing(true) : serious ? setAsking(true) : save.submit())}>{save.busy ? t('Po ruhet…') : t('Ruaj programin')}</button>
            </>
          )}
        </div>
        <FormError message={nothing ? t('Shto së paku një ushtrim.') : save.error ?? remove.error ?? maxError} />
        {deleting ? (
          <ConfirmBox label={t('Fshije programin tim')} no={t('Jo, mbaje')} yes={remove.busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={remove.busy} onNo={() => setDeleting(false)} onYes={() => remove.submit()}>
            <Rich text="<b>Ta fshijmë programin tënd?</b> Stërvitjet e bëra mbeten te kalendari." />
          </ConfirmBox>
        ) : (
          <div className="own__end">
            {changed && <p className="muted">{t('Ndryshimet nuk janë ruajtur ende.')}</p>}
            {changed && <button type="button" className="button button--quiet" onClick={() => leave()}>{t('Hidhi ndryshimet')}</button>}
            {saved && <button type="button" className="button button--quiet" onClick={() => setDeleting(true)}>{t('Fshije programin tim')}</button>}
          </div>
        )}
      </div>

      {open === 'add' && (
        <AddExercises
          added={exercises.map((e) => e.id)} missing={missingMuscles(days)} stage={stage} health={health} onClose={close}
          onToggle={(id) => setExercises(exercises.some((e) => e.id === id) ? exercises.filter((e) => e.id !== id) : [...exercises, suggestedDose(id, stage)])}
        />
      )}
      {dosed && (
        <DoseSheet
          exercise={dosed} suggested={suggestedDose(dosed.id, stage)} at={exercises.indexOf(dosed)} count={exercises.length} onClose={close}
          onChange={(next) => setExercises(exercises.map((e) => (e === dosed ? next : e)))}
          onMove={(by) => {
            const next = exercises.filter((e) => e !== dosed);
            next.splice(exercises.indexOf(dosed) + by, 0, dosed);
            setExercises(next);
          }}
          onRemove={() => { setExercises(exercises.filter((e) => e !== dosed)); close(); }}
          onRule={isCardio(dosed.id) ? undefined : () => setOpen({ rule: dosed.id })}
          onSuperset={!isCardio(dosed.id) && exercises.filter((e) => !isCardio(e.id)).length > 1 ? () => setOpen({ superset: dosed.id }) : undefined}
        />
      )}
      {ruled && (
        <RuleSheet
          exercise={ruled} max={maxes[ruled.id] ?? null} stage={stage} onClose={closeRule}
          onChange={(rule) => setExercises(exercises.map((e) => { if (e !== ruled) return e; const { rule: _, ...rest } = e; return rule ? { ...rest, rule } : rest; }))}
          onMax={(kg) => setMaxes(({ [ruled.id]: _, ...rest }) => (kg === null ? rest : { ...rest, [ruled.id]: kg }))}
        />
      )}
      {open === 'program' && (
        <ProgramNameSheet name={draft.name} folder={draft.folder} folders={foldersOf(programs)} onClose={close} onSave={(name, folder) => { keep({ name, folder }); close(); }} />
      )}
      {made && (
        <Sheet title={t('Programi u ruajt')} keepOpen onClose={() => navigate('/programi-im')}>
          <p>{t('Dëshiron të stërvitesh me të tani?')}</p>
          <FormError message={use.error} />
          <div className="form__buttons">
            <button type="button" className="button button--quiet" onClick={() => navigate('/programi-im')}>{t('Më vonë')}</button>
            <button type="button" className="button button--accent" disabled={use.busy} onClick={() => use.submit()}>{t('Përdore tani')}</button>
          </div>
        </Sheet>
      )}
      {typeof open === 'object' && open && 'superset' in open && (
        <SupersetSheet
          exercises={exercises.filter((e) => !isCardio(e.id)).map((e) => ({ ...e, name: infoOf(e.id).name }))} id={open.superset} onClose={close}
          onChange={(next) => setExercises(exercises.map((e) => { const { superset: _, ...rest } = e; const superset = next.find((n) => n.id === e.id)?.superset; return superset === undefined ? rest : { ...rest, superset }; }))}
        />
      )}
      {open === 'name' && workout && (
        <NameSheet
          workout={workout} onClose={close}
          onSave={(name, to) => { change(moveDay(days.map((d) => (d === workout || (plan?.turns && workout.name && d.name === workout.name) ? { ...d, name } : d)), day, to)); setDay(to); close(); }}
          onRemove={() => { setExercises([]); close(); }}
        />
      )}
    </section>
  );
}
