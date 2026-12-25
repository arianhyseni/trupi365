import { Link } from 'react-router';
import { steps } from '../data/aerobicsProgram';
import type { AerobicsClass } from '../lib/aerobics';
import type { WeekExercise } from '../lib/week';
import { ExerciseName } from './ExerciseName';
import { t } from '../i18n';

/** What an aerobics class is made of, before it starts. */
export function ClassPlan({ lesson: { parts, minutes, speed, bigger, combinations }, floor }: { lesson: AerobicsClass; floor: WeekExercise[] }) {
  const { warmUp, aerobics, coolDown } = parts;
  return (
    <div className="class-plan">
      <p>
        {floor.length
          ? t('{minutes} minuta: {warmUp} ngrohje, {aerobics} aerobi, {floorMinutes} Pilates dhe forcë, {coolDown} qetësim dhe zgjatje.', { minutes, warmUp, aerobics, floorMinutes: parts.floor, coolDown })
          : t('{minutes} minuta: {warmUp} ngrohje, {aerobics} aerobi, {coolDown} qetësim dhe zgjatje.', { minutes, warmUp, aerobics, coolDown })}
        {' '}{t('Ritmi: {speed} rrahje në minutë.', { speed })}
        {bigger && <> {t('Hapat i di tashmë, prandaj bëji më të mëdhenj dhe përdori krahët.')}</>}
      </p>
      {combinations.map((combination, n) => (
        <section key={combination.join()}>
          <h3>{combinations.length > 1 ? t('Kombinimi {number}', { number: n + 1 }) : t('Kombinimi yt')}</h3>
          <ol className="class-steps">
            {combination.map((id) => <li key={id}>{steps[id].name}</li>)}
          </ol>
        </section>
      ))}
      {floor.length > 0 && (
        <section>
          <h3>{t('Pilates dhe forcë')}</h3>
          <ExerciseRows exercises={floor} />
        </section>
      )}
    </div>
  );
}

/** Exercises with their sets, each one a link to its page. */
export const ExerciseRows = ({ exercises }: { exercises: WeekExercise[] }) => (
  <ul className="day-list exercise-rows">
    {exercises.map((e) => (
      <li key={e.link}>
        <Link to={e.link}><ExerciseName id={e.plan.id} name={e.name} /></Link>
        <span className="exercise-rows__dose"><b>{e.dose}</b>{e.plan.perSide && <small>{t('Për çdo anë')}</small>}</span>
      </li>
    ))}
  </ul>
);
