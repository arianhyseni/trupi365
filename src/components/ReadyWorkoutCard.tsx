import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import type { Account } from '../account/data';
import { useAccount } from '../account/useAccount';
import { SENIOR_AGE, bodyReps, holdSeconds } from '../data/fitnessProgram';
import { figures } from '../data/figures';
import type { LibraryExercise } from '../data/library';
import { readySets, readyWorkouts, type ReadyPlace } from '../data/readyWorkouts';
import { partsOf, todayIso } from '../lib/date';
import { mayUseReady, readyAmount, readyDose, readyLength } from '../lib/readyWorkout';
import { Choice } from './Choice';
import { ExerciseNames } from './ExerciseName';
import { Rich } from './Rich';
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
  if (!readyWorkouts[props.area] || status === 'loading') return null;
  return status === 'in' ? <ForMember {...props} /> : <Workout {...props} account={null} />;
}

/** Waits for the health answers, because they decide whether the workout is shown. */
function ForMember(props: Props) {
  const { account } = useAccount();
  if (!account) return null;
  if (!mayUseReady(account.health)) {
    return (
      <div className="notice ready__notice">
        <p><Rich text="<b>Stërvitjet gati nuk përshtaten me përgjigjet e tua për shëndetin.</b> Ndiq programin te <a>Java ime</a> ose pyet mjekun." tags={{ a: <Link to="/java-ime" /> }} /></p>
      </div>
    );
  }
  return <Workout {...props} account={account} />;
}

const places: { value: ReadyPlace; label: string }[] = [{ value: 'home', label: t('Shtëpi') }, { value: 'gym', label: t('Palestër') }];

function Workout({ area, exercises, account }: Props & { account: Account | null }) {
  const profile = account?.profile;
  const [place, setPlace] = useState<ReadyPlace>(profile && profile.place !== 'home' ? 'gym' : 'home');
  const workout = readyWorkouts[area];
  const senior = !!profile?.birth_year && partsOf(todayIso()).year - profile.birth_year >= SENIOR_AGE;
  const items = workout[place].flatMap((id) => {
    const exercise = exercises.find((e) => e.id === id);
    return exercise ? [{ exercise, dose: readyDose(id, senior) }] : [];
  });
  const minutes = (sets: number) => readyLength(items.map((item) => item.dose), sets);

  return (
    <div className="card ready">
      <div>
        <h2>{area === 'all' ? t('Stërvitje gati për gjithë trupin') : t('Stërvitje gati')}</h2>
        <p className="muted">{t('{from}–{to} minuta, bashkë me ngrohjen', { from: minutes(readySets.beginner), to: minutes(readySets.trained) })}{place === 'home' && <> · {workout.homeNeeds}</>}</p>
        <Choice label={t('Vendi')} hideLabel options={places} value={place} onChange={setPlace} />
        <p className="ready__how">{t('Nëse je fillestar, bëj {few} seri nga çdo ushtrim, {from}–{to} përsëritje te ato pa pesha, dhe mbaj {hold} sekonda. Të tjerët bëjnë {many} seri.', { few: readySets.beginner, many: readySets.trained, from: bodyReps.beginner[0], to: bodyReps.beginner[1], hold: holdSeconds.beginner })}</p>
        {area !== 'all' && <p className="ready__how">{t('Stërvite të njëjtën pjesë përsëri pas 48 orësh.')}</p>}
      </div>
      <div>
        <ol>
          {items.map(({ exercise, dose }) => (
            <li key={exercise.id}>
              <Link to={`/ushtrimet/${exercise.slug}`}>
                {figures[exercise.id] ? <img src={figures[exercise.id]!.still} alt="" width="440" height="550" loading="lazy" /> : <span />}
                <span>
                  <b><ExerciseNames {...exercise} /></b>
                  {exercise.id === 'diamondPushUp' && <small>{t('Fillestarët e bëjnë në gjunjë')}</small>}
                </span>
                <span className="exercise-rows__dose">
                  <b>{readySets.beginner}–{readySets.trained} × {readyAmount(dose)}</b>
                  {dose.perSide && <small>{t('Për çdo anë')}</small>}
                  <small>{t('Pushim {rest} s', { rest: dose.rest })}</small>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        {!account && <p className="muted">{t('Nëse ke një sëmundje, dhimbje, je shtatzënë ose ke lindur së fundi, pyet mjekun para se të fillosh.')}</p>}
        <StopSigns />
      </div>
    </div>
  );
}
