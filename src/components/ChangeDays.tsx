import { useState } from 'react';
import { updateProfile } from '../account/data';
import type { Profile } from '../account/options';
import { useUserId } from '../account/useUserId';
import { trainingDaysOf } from '../lib/trainingDays';
import { EditForm } from './EditForm';
import { Pad, padIcons } from './Pad';
import { DayFields, weekProblem } from './ProfileFields';
import { Sheet } from './Sheet';
import { t } from '../i18n';

interface Props {
  profile: Profile;
  reload: () => Promise<void>;
}

/** Moves the workouts to other weekdays, straight from the week. */
export function ChangeDays(props: Props) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Pad label={t('Ditët')} icon={padIcons.days} aria-haspopup="dialog" onClick={() => setOpen(true)} />
      {open && <Sheet title={t('Ditët e stërvitjes')} keepOpen onClose={close}><DaysForm {...props} close={close} /></Sheet>}
    </>
  );
}

function DaysForm({ profile, reload, close }: Props & { close: () => void }) {
  const userId = useUserId();
  const { sport, days_per_week, training_days } = profile;
  const [value, setValue] = useState({ days_per_week, training_days: training_days && trainingDaysOf(profile) });
  return (
    <EditForm check={() => weekProblem(sport, value)} save={() => updateProfile(userId, value)} {...{ reload, close }}>
      <DayFields sport={sport} split={profile.split} value={value} onChange={(changes) => setValue((v) => ({ ...v, ...changes }))} />
    </EditForm>
  );
}
