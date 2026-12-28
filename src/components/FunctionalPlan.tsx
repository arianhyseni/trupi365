import type { WeekWorkout } from '../lib/week';
import { DayRows } from './WeekView';
import { t } from '../i18n';

/** The strength part and the round of a workout. */
export function FunctionalPlan({ workout: { exercises, timed } }: { workout: WeekWorkout }) {
  const strength = exercises.filter((e) => !e.plan.circuit);
  const round = exercises.filter((e) => e.plan.circuit);
  return (
    <div className="class-plan">
      {strength.length > 0 && <section><h3>{t('Forcë')}</h3><DayRows exercises={strength} /></section>}
      <section>
        <h3>{timed ? t('Rrethi, {timed} minuta me kohë', { timed }) : round[0].sets === 1 ? t('Rrethi, 1 herë') : t('Rrethi, {sets} herë', { sets: round[0].sets })}</h3>
        <DayRows exercises={round} circuit />
      </section>
    </div>
  );
}
