import { useState } from 'react';
import { sportLooks } from '../data/sportLooks';
import { updateProfile } from '../account/data';
import type { Profile } from '../account/options';
import { useUserId } from '../account/useUserId';
import { splitOf, type SplitId } from '../data/splits';
import { t } from '../i18n';
import { EditForm } from './EditForm';
import { Pic } from './Pic';
import { Sheet } from './Sheet';

interface Props {
  profile: Profile;
  /** The split of this week. */
  current: SplitId;
  /** What fits the member, with the suggested one first. */
  choices: SplitId[];
  reload: () => Promise<void>;
}

/** Chooses how the workouts are split over the week. */
export function ChangeSplit(props: Props) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  if (props.choices.length < 2) return null;
  return (
    <>
      <Pic colors="own" image={sportLooks.crossfit.alone} size={180} label={t('Ndarja')} title={splitOf(props.current).name} aria-haspopup="dialog" onClick={() => setOpen(true)} />
      {open && <Sheet title={t('Ndarja e stërvitjeve')} className="sheet--splits" keepOpen onClose={close}><SplitForm {...props} close={close} /></Sheet>}
    </>
  );
}

function SplitForm({ profile, current, choices, reload, close }: Props & { close: () => void }) {
  const userId = useUserId();
  const [value, setValue] = useState(current);
  const [suggested] = choices;
  return (
    // The suggested one is saved as empty, so it changes with the member's answers.
    <EditForm check={() => null} save={() => updateProfile(userId, { split: value === suggested ? null : value })} {...{ reload, close }}>
      <p>{t('Për {days} ditë në javë. Këto u përshtaten përvojës, kohës, vendit dhe dhimbjeve që ke shënuar.', { days: profile.days_per_week })}</p>
      <div className="choice choice--splits" role="group" aria-label={t('Ndarja e stërvitjeve')}>
        <div className="choice__options">
          {choices.map((id) => (
            <button key={id} type="button" aria-pressed={id === value} onClick={() => setValue(id)}>
              {splitOf(id).name}{id === suggested && <small>{t('E sugjeruar')}</small>}
            </button>
          ))}
        </div>
      </div>
      <p className="split-info" role="status">{splitOf(value).info}</p>
    </EditForm>
  );
}
