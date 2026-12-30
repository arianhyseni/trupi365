import { useState } from 'react';
import calendar from '../assets/objects/calendar.webp';
import type { Profile } from '../account/options';
import { trainingDaysOf } from '../lib/trainingDays';
import { WeekSheet } from './PartForms';
import { Pic } from './Pic';
import { t } from '../i18n';

interface Props {
  profile: Profile;
  reload: () => Promise<void>;
}

/** Moves the workouts to other weekdays, straight from the week. */
export function ChangeDays(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pic colors="calendar" image={calendar} size={210} label={t('Ditët')} title={t('{count} ditë', { count: trainingDaysOf(props.profile).length })} aria-haspopup="dialog" onClick={() => setOpen(true)} />
      {open && <WeekSheet {...props} onClose={() => setOpen(false)} />}
    </>
  );
}
