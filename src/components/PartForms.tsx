import { useState } from 'react';
import { updateProfile } from '../account/data';
import type { Profile, SavedHealth } from '../account/options';
import { useUserId } from '../account/useUserId';
import { WEIGHT_PROBLEM, parseWeight } from '../lib/body';
import { todayIso } from '../lib/date';
import { lowestTarget, targetRule } from '../lib/goal';
import { formatNumber } from '../lib/text';
import { trainingDaysOf } from '../lib/trainingDays';
import type { Room } from '../lib/useRoom';
import { t } from '../i18n';
import { EditForm } from './EditForm';
import { Field } from './FormParts';
import { weekProblem } from './ProfileFields';
import { Rich } from './Rich';
import { Sheet } from './Sheet';
import { GoalStep, WeekStep } from './StartSteps';

export interface PartProps {
  profile: Profile;
  reload: () => Promise<void>;
  close: () => void;
}

/** One question of the sign-up again, with the saved answer. */
export const PartForm = ({ room, children, ...form }: { room: Room | 'photo' } & Omit<Parameters<typeof EditForm>[0], 'className'>) => (
  <EditForm {...form} className="part"><div className={`part__body questions__body--${room}`}>{children}</div></EditForm>
);

/** The goal with its date, and the weight to aim for when the goal is to lose some. */
export function GoalForm({ profile, health, reload, close }: PartProps & { health: SavedHealth | null }) {
  const userId = useUserId();
  const today = todayIso();
  // A date that has passed can't be chosen again.
  const [value, setValue] = useState({ goal: profile.goal, target_date: profile.target_date && profile.target_date >= today ? profile.target_date : null });
  const { goal } = value;
  const [target, setTarget] = useState(profile.target_weight_kg === null ? '' : formatNumber(profile.target_weight_kg));
  const rule = targetRule(profile, health);
  const asked = goal === 'weight' && rule === 'yes';

  const check = () => {
    if (!asked || !target.trim()) return null;
    const kg = parseWeight(target);
    if (kg === null) return WEIGHT_PROBLEM;
    const lowest = lowestTarget(profile.height_cm!);
    if (kg < lowest) return t('Për gjatësinë tënde, zgjidh së paku {kg} kg.', { kg: formatNumber(lowest) });
    // A target that was reached can stay.
    if (profile.weight_kg !== null && kg >= profile.weight_kg && kg !== profile.target_weight_kg) return t('Zgjidh një peshë më të vogël se pesha jote tani, {kg} kg.', { kg: formatNumber(profile.weight_kg) });
    return null;
  };
  const save = () => updateProfile(userId, { ...value, ...(asked && { target_weight_kg: parseWeight(target) }) });

  return (
    <PartForm room="goal" {...{ check, save, reload, close }}>
      <GoalStep value={value} onChange={(changes) => setValue((v) => ({ ...v, ...changes }))} />
      {goal === 'weight' && (
        <div className="goal-weight">
          {asked && <Field label={t('Pesha që synon (kg)')} hint={t('Mund ta lësh bosh.')} inputMode="decimal" autoComplete="off" maxLength={6} value={target} onChange={(e) => setTarget(e.target.value)} />}
          {rule === 'height' && <p className="muted"><Rich text={'Për ta vendosur peshën që synon, shkruaje së pari gjatësinë te "Profili im".'} /></p>}
          {rule === 'no' && <p className="muted">{t('Tani për tani nuk vendosim peshë për të synuar. Për ushqimin dhe peshën fol me mjekun.')}</p>}
        </div>
      )}
    </PartForm>
  );
}

/** Which days, and how many minutes. */
export function WeekForm({ profile, reload, close }: PartProps) {
  const userId = useUserId();
  const { sport, days_per_week, training_days, minutes } = profile;
  const [value, setValue] = useState({ days_per_week, training_days: training_days && trainingDaysOf(profile), minutes });
  return (
    <PartForm room="week" check={() => weekProblem(sport, value)} save={() => updateProfile(userId, value)} {...{ reload, close }}>
      <WeekStep sport={sport} split={profile.split} value={value} onChange={(changes) => setValue((v) => ({ ...v, ...changes }))} />
    </PartForm>
  );
}

/** The same window as on "Profili im", for other pages. */
export const GoalSheet = ({ onClose, ...form }: Omit<Parameters<typeof GoalForm>[0], 'close'> & { onClose: () => void }) => (
  <Sheet title={t('Çfarë dëshiron më shumë?')} room="goal" className="sheet--part sheet--tall sheet--two" keepOpen onClose={onClose}><GoalForm {...form} close={onClose} /></Sheet>
);

export const WeekSheet = ({ onClose, ...form }: Omit<PartProps, 'close'> & { onClose: () => void }) => (
  <Sheet title={t('Cilat ditë ke?')} room="week" className="sheet--part sheet--tall sheet--two" keepOpen onClose={onClose}><WeekForm {...form} close={onClose} /></Sheet>
);
