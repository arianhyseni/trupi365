import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { HEALTH_VERSION } from '../account/options';
import { hasSavedSession } from '../account/supabase';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import { bodyReps, holdSeconds } from '../data/fitnessProgram';
import { figures } from '../data/figures';
import type { LibraryExercise } from '../data/library';
import { readyMinutes, readySets, readyWorkouts, type ReadyPlace } from '../data/readyWorkouts';
import { todayIso } from '../lib/date';
import { stageOf } from '../lib/program';
import { VISITOR, mayUseReady, readyAmount, readyDose, readyLength, readyPlan, setsFor } from '../lib/readyWorkout';
import type { ExercisePlan } from '../lib/training';
import { Choice } from './Choice';
import { ExerciseNames } from './ExerciseName';
import { Rich } from './Rich';
import { StartButton } from './StartButton';
import { StopSigns } from './StopSigns';
import { t } from '../i18n';

interface Props {
  /** The id of the part of the body, or "all". */
  area: string;
  /** The library without the exercises that an admin has hidden. */
  exercises: LibraryExercise[];
}

/** A finished workout for one part of the body, above its exercises. */
export function ReadyWorkoutCard(props: Props) {
  const { status } = useAuth();
  if (!readyWorkouts[props.area] || (status === 'loading' && hasSavedSession())) return null;
  if (status === 'in') return <ForMember {...props} />;
  return <Workout {...props} start={() => <SignUp to="/regjistrohu">{t('Regjistrohu për ta filluar dhe ruajtur')}</SignUp>} />;
}

const SignUp = ({ to, children }: { to: string; children: ReactNode }) => <p className="start"><Link className="button button--accent button--big" to={to}>{children}</Link></p>;

/** Waits for the answers, because they decide whether the workout is shown, and with how many sets. */
function ForMember(props: Props) {
  const { account } = useAccount();
  const history = useWorkouts();
  if (!account || (!history.workouts && !history.error)) return null;
  const { profile, health } = account;
  if (!mayUseReady(health)) {
    return (
      <div className="notice ready__notice">
        <p><Rich text="<b>Stërvitjet gati nuk përshtaten me përgjigjet e tua për shëndetin.</b> Ndiq programin te <a>Java ime</a> ose pyet mjekun." tags={{ a: <Link to="/java-ime" /> }} /></p>
      </div>
    );
  }
  if (!profile) return <Workout {...props} start={() => <SignUp to="/fillimi">{t('Përgjigju pyetjeve për ta filluar')}</SignUp>} />;

  const { name } = readyWorkouts[props.area];
  const extra = t('ngrohjen ({warmUp}\u00a0min) dhe zgjatjen në fund ({coolDown}\u00a0min)', readyMinutes);
  return (
    <Workout
      {...props}
      who={stageOf(profile, health, { today: todayIso(), workouts: history.workouts ?? [] })}
      from={profile.place === 'home' ? 'home' : 'gym'}
      healthKnown={health?.questions_version === HEALTH_VERSION}
      start={(plans, minutes) => (
        <>
          <StartButton workout={{ name: t(name), circuit: false, plans, intro: [t('Rreth {workout} minuta, bashkë me {extra}. Ngrohu me lëvizje të lehta dhe një seri të lehtë.', { workout: minutes, extra })] }} />
          <p className="ready__how">{t('Ruhet te kalendari, por nuk e zëvendëson një ditë të programit tënd.')}</p>
        </>
      )}
    />
  );
}

const places: { value: ReadyPlace; label: string }[] = [{ value: 'home', label: t('Shtëpi') }, { value: 'gym', label: t('Palestër') }];

interface WorkoutProps extends Props {
  /** Without it, the reader is a visitor or has not answered the questions. */
  who?: Parameters<typeof readyDose>[1];
  from?: ReadyPlace;
  /** The health questions are answered, so the general warning is not needed. */
  healthKnown?: boolean;
  start: (plans: ExercisePlan[], minutes: number) => ReactNode;
}

function Workout({ area, exercises, who, from = 'home', healthKnown = false, start }: WorkoutProps) {
  const [place, setPlace] = useState(from);
  const workout = readyWorkouts[area];
  const items = workout[place].flatMap((id) => {
    const exercise = exercises.find((e) => e.id === id);
    return exercise ? [{ id, exercise, dose: readyDose(id, who ?? VISITOR) }] : [];
  });
  const minutes = (sets: number) => readyLength(items.map((item) => item.dose), sets);
  const sets = setsFor(who ?? VISITOR);

  return (
    <div className="card ready">
      <div>
        <h2>{area === 'all' ? t('Stërvitje gati për gjithë trupin') : t('Stërvitje gati')}</h2>
        <p className="muted">{who ? t('{minutes} minuta, bashkë me ngrohjen', { minutes: minutes(sets) }) : t('{from}–{to} minuta, bashkë me ngrohjen', { from: minutes(readySets.beginner), to: minutes(readySets.trained) })}{place === 'home' && <> · {workout.homeNeeds}</>}</p>
        <Choice label={t('Vendi')} hideLabel options={places} value={place} onChange={setPlace} />
        {!who && <p className="ready__how">{t('Nëse je fillestar, bëj {few} seri nga çdo ushtrim, {from}–{to} përsëritje te ato pa pesha, dhe mbaj {hold} sekonda. Të tjerët bëjnë {many} seri.', { few: readySets.beginner, many: readySets.trained, from: bodyReps.beginner[0], to: bodyReps.beginner[1], hold: holdSeconds.beginner })}</p>}
        {area !== 'all' && <p className="ready__how">{t('Stërvite të njëjtën pjesë përsëri pas 48 orësh.')}</p>}
        {start(items.map(({ id, exercise, dose }) => readyPlan(id, exercise.name, dose, sets)), minutes(sets))}
      </div>
      <div>
        <ol>
          {items.map(({ exercise, dose }) => (
            <li key={exercise.id}>
              <Link to={`/ushtrimet/${exercise.slug}`}>
                {figures[exercise.id] ? <img src={figures[exercise.id]!.still} alt="" width="440" height="550" loading="lazy" /> : <span />}
                <span>
                  <b><ExerciseNames {...exercise} /></b>
                  {exercise.id === 'diamondPushUp' && (!who || who.level === 'beginner') && <small>{t('Fillestarët e bëjnë në gjunjë')}</small>}
                </span>
                <span className="exercise-rows__dose">
                  <b>{who ? sets : `${readySets.beginner}–${readySets.trained}`} × {readyAmount(dose)}</b>
                  {dose.perSide && <small>{t('Për çdo anë')}</small>}
                  <small>{t('Pushim {rest} s', { rest: dose.rest })}</small>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        {!healthKnown && <p className="muted">{t('Nëse ke një sëmundje, dhimbje, je shtatzënë ose ke lindur së fundi, pyet mjekun para se të fillosh.')}</p>}
        <StopSigns />
      </div>
    </div>
  );
}
