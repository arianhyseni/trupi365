import { useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import program from '../assets/objects/program.webp';
import { Poster } from '../components/Poster';
import { deleteOwnProgram, saveOwnProgram } from '../account/data';
import { keepOwnDraft, readOwnDraft } from '../account/ownDraft';
import type { Profile, SavedHealth } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { useUserId } from '../account/useUserId';
import { useWorkouts } from '../account/workouts';
import { AddExercises } from '../components/AddExercises';
import { ConfirmBox } from '../components/ConfirmBox';
import { ExerciseName } from '../components/ExerciseName';
import { FormError, FormPage } from '../components/FormParts';
import { MuscleSets } from '../components/MuscleSets';
import { DoseSheet, NameSheet } from '../components/OwnSheets';
import { SupersetSheet } from '../components/WorkoutTools';
import { Mark, ProgramReview, Seal, verdictTitle } from '../components/ProgramReview';
import { Rich } from '../components/Rich';
import { figures } from '../data/figures';
import { isCardio } from '../data/ownExtras';
import { shortWeekdays, weekdays } from '../data/plans';
import { todayIso } from '../lib/date';
import { partnersOf, withoutLonely } from '../lib/superset';
import { isPerSide, mayAdd, minutesOf, moveDay, muscleWork, ownDose, ownLibrary, ownLimits, ownMinutes, ownName, suggestedDose, withMinutes, type OwnDay, type OwnExercise } from '../lib/ownProgram';
import { stageOf, type Stage } from '../lib/program';
import { checks, missingMuscles, reviewOwn } from '../lib/review';
import { useSportColor } from '../lib/useSportColor';
import { mayTrain } from '../lib/week';
import { t } from '../i18n';

const byId = new Map(ownLibrary.map((e) => [e.id, e]));

export function OwnProgramPage() {
  const { account, error } = useAccount();
  const history = useWorkouts();
  useSportColor(account?.profile?.sport);
  const problem = error ?? history.error;
  if (problem) return <FormPage title={t('Programi im')}><FormError message={problem} /></FormPage>;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const { profile, health, own } = account;
  if (!profile) return <Navigate to="/fillimi" replace />;
  if (!mayTrain(health)) return <Navigate to="/java-ime" replace />;
  return <Builder profile={profile} health={health} saved={own?.days ?? null} stage={stageOf(profile, health, { today: todayIso(), workouts: history.workouts })} />;
}

const showReview = () => document.getElementById('review')?.scrollIntoView({ block: 'start' });

interface Props {
  profile: Profile;
  health: SavedHealth | null;
  /** Null when there is no own program yet. */
  saved: OwnDay[] | null;
  stage: Stage;
}

function Builder({ profile, health, saved, stage }: Props) {
  const userId = useUserId();
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { days?: OwnDay[] } | null };
  // A copy of the current week is only the start of a new program.
  const [kept] = useState(() => readOwnDraft(userId));
  const [days, setDays] = useState<OwnDay[]>(kept ?? (saved?.length ? saved : state?.days ?? []));
  const [changed, setChanged] = useState(kept !== null);
  const [day, setDay] = useState(() => (days.length ? Math.min(...days.map((d) => d.day)) : 0));
  const [open, setOpen] = useState<'add' | 'name' | { dose: string } | { superset: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [empty, setEmpty] = useState(false);
  /** Asks once more before saving a program with a serious remark. */
  const [asking, setAsking] = useState(false);
  /** The program before the last fix. */
  const [before, setBefore] = useState<OwnDay[] | null>(null);
  const close = () => setOpen(null);

  const change = (next: OwnDay[]) => {
    const filled = next.filter((d) => d.exercises.length);
    setDays(filled);
    setChanged(true);
    setEmpty(false);
    setAsking(false);
    setBefore(null);
    keepOwnDraft(userId, filled);
  };
  const fix = (next: OwnDay[]) => {
    change(next);
    setBefore(days);
  };
  const workout = days.find((d) => d.day === day);
  const exercises = workout?.exercises ?? [];
  const setExercises = (next: OwnExercise[]) =>
    change(workout ? days.map((d) => (d === workout ? { ...d, exercises: withoutLonely(next) } : d)) : [...days, { day, name: '', exercises: next }]);

  const leave = () => {
    keepOwnDraft(userId, null);
    navigate('/java-ime');
  };
  const save = useSubmit(async () => {
    await saveOwnProgram([...days].sort((a, b) => a.day - b.day));
    leave();
  });
  const remove = useSubmit(async () => {
    await deleteOwnProgram(userId);
    leave();
  });

  const dosed = typeof open === 'object' && open && 'dose' in open ? exercises.find((e) => e.id === open.dose) : undefined;
  const remarks = useMemo(() => (days.length ? reviewOwn(days, stage, health, profile.split) : null), [days, stage, health, profile.split]);
  const serious = remarks?.some((r) => r.severity === 'high') ?? false;
  const week = days.flatMap((d) => d.exercises).map(muscleWork);

  return (
    <section className="own">
      <title>{t('Programi im, Trupi365')}</title>
      <Poster title={t('Programi im')} image={program} size={[300, 620]} out={[90, -40]}>
        <p>{days.length ? t('{count} ditë', { count: days.length }) : t('Zgjidh ditën dhe shto ushtrime')}</p>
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
                const name = byId.get(e.id)!.name;
                const cardio = isCardio(e.id);
                const count = cardio ? minutesOf(e) : e.sets;
                const [least, most] = cardio ? ownLimits.minutes : ownLimits.sets;
                const setCount = (n: number) => setExercises(exercises.map((x) => (x === e ? (cardio ? withMinutes(e, n) : { ...e, sets: n }) : x)));
                return (
                  <li key={e.id}>
                    {figures[e.id] ? <img src={figures[e.id]!.still} alt="" width="440" height="550" /> : <span />}
                    <span>
                      <b><ExerciseName id={e.id} name={name} /></b>
                      {e.superset !== undefined && <small className="own__with">{t('Superseri me {names}.', { names: partnersOf(exercises, e).map((o) => byId.get(o.id)!.name).join(', ') })}</small>}
                      {remark && <span className={`own__flag is-${remark.severity}`}><Mark kind={remark.severity} />{mayAdd(e.id, stage, health) ? checks[remark.check] : t('Nuk i përshtatet përgjigjeve të tua për shëndetin')}</span>}
                    </span>
                    <span className="own__sets">
                      <button type="button" aria-label={cardio ? t('{name}, një minutë më pak', { name }) : t('{name}, një seri më pak', { name })} disabled={count <= least} onClick={() => setCount(count - 1)}>−</button>
                      <button type="button" className="own__dose" aria-haspopup="dialog" onClick={() => setOpen({ dose: e.id })}>
                        {ownDose(e)}
                        <small>{cardio ? t('pa ndalesë') : t(isPerSide(e.id) ? 'për çdo anë, pushim {rest} s' : 'pushim {rest} s', { rest: e.rest })}</small>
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
              <button type="button" className="button button--accent button--big" disabled={save.busy} onClick={() => (!days.length ? setEmpty(true) : serious ? setAsking(true) : save.submit())}>{save.busy ? t('Po ruhet…') : t('Ruaj programin')}</button>
            </>
          )}
        </div>
        <FormError message={empty ? t('Shto së paku një ushtrim.') : save.error ?? remove.error} />
        {deleting ? (
          <ConfirmBox label={t('Fshije programin tim')} no={t('Jo, mbaje')} yes={remove.busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={remove.busy} onNo={() => setDeleting(false)} onYes={() => remove.submit()}>
            <Rich text="<b>Ta fshijmë programin tënd?</b> Stërvitjet e bëra mbeten te kalendari." />
          </ConfirmBox>
        ) : (
          <div className="own__end">
            {changed && <p className="muted">{t('Ndryshimet nuk janë ruajtur ende.')}</p>}
            {changed && <button type="button" className="button button--quiet" onClick={leave}>{t('Hidhi ndryshimet')}</button>}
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
          onSuperset={!isCardio(dosed.id) && exercises.filter((e) => !isCardio(e.id)).length > 1 ? () => setOpen({ superset: dosed.id }) : undefined}
        />
      )}
      {typeof open === 'object' && open && 'superset' in open && (
        <SupersetSheet
          exercises={exercises.filter((e) => !isCardio(e.id)).map((e) => ({ ...e, name: byId.get(e.id)!.name }))} id={open.superset} onClose={close}
          onChange={(next) => setExercises(exercises.map((e) => { const { superset: _, ...rest } = e; const superset = next.find((n) => n.id === e.id)?.superset; return superset === undefined ? rest : { ...rest, superset }; }))}
        />
      )}
      {open === 'name' && workout && (
        <NameSheet
          workout={workout} onClose={close}
          onSave={(name, to) => { change(moveDay(days.map((d) => (d === workout ? { ...d, name } : d)), day, to)); setDay(to); close(); }}
          onRemove={() => { setExercises([]); close(); }}
        />
      )}
    </section>
  );
}
