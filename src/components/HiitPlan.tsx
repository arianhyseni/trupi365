import { Link } from 'react-router';
import { moves } from '../data/hiitProgram';
import { intervalMinutes, type HiitClass } from '../lib/hiit';
import type { WeekExercise } from '../lib/week';
import { ExerciseRows } from './ClassPlan';
import { t } from '../i18n';

/** What a HIIT class is made of, before it starts. */
export function HiitPlan({ lesson, exercises }: { lesson: HiitClass; exercises: WeekExercise[] }) {
  const { parts, minutes, work, rest } = lesson;
  const { warmUp, floor, coolDown } = parts;
  const linkOf = (name: string) => exercises.find((e) => e.name === name)?.link;
  // Rounds take turns, so the first two show them all.
  const different = lesson.rounds.slice(0, 2);
  const intervals = intervalMinutes(parts.rounds);
  return (
    <div className="class-plan">
      <p>
        {floor
          ? t('{minutes} minuta: {warmUp} ngrohje, {intervals} intervale, {floor} ushtrime të qeta në dysheme, {coolDown} qetësim dhe zgjatje.', { minutes, warmUp, intervals, floor, coolDown })
          : t('{minutes} minuta: {warmUp} ngrohje, {intervals} intervale, {coolDown} qetësim dhe zgjatje.', { minutes, warmUp, intervals, coolDown })}
      </p>
      <p className="hiit-times"><b>{work}{'\u00a0'}s</b> {t('punë')} <b>{rest}{'\u00a0'}s</b> {t('pushim')}</p>
      {different.map((round, n) => (
        <section key={n}>
          <h3>{lesson.rounds.length < 2 ? t('Rrethi yt') : n + 2 < lesson.rounds.length ? t('Rrethi {first} dhe {second}', { first: n + 1, second: n + 3 }) : t('Rrethi {number}', { number: n + 1 })}</h3>
          <ol className="class-steps">
            {round.map((id, i) => { const { name } = moves[id]; const link = linkOf(name); return <li key={i}>{link ? <Link to={link}>{name}</Link> : name}</li>; })}
          </ol>
        </section>
      ))}
      {floor > 0 && <section><h3>{t('Ushtrime në dysheme')}</h3><ExerciseRows exercises={exercises.slice(-lesson.floor.length)} /></section>}
    </div>
  );
}
