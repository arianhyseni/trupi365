import { deleteAccount } from '../account/data';
import { keepOpenClass } from '../account/openClass';
import { keepOwnDraft } from '../account/ownDraft';
import { useSubmit } from '../account/useSubmit';
import { keepOpenWorkout } from '../account/workouts';
import { t } from '../i18n';
import { ConfirmBox } from './ConfirmBox';
import { FormError } from './FormParts';
import { Rich } from './Rich';

interface Props {
  userId: string;
  onNo: () => void;
  onDeleted: () => void;
}

/** Asks once more, then deletes the member's account with everything in it, also what this device still holds. */
export function ConfirmDelete({ userId, onNo, onDeleted }: Props) {
  const { busy, error, submit } = useSubmit(async () => {
    await deleteAccount();
    keepOpenWorkout(userId, null);
    keepOwnDraft(userId, null);
    keepOpenClass(userId, null);
    onDeleted();
  });
  return (
    <>
      <ConfirmBox label={t('Konfirmo fshirjen')} no={t('Jo, mbaje')} yes={busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={busy} onNo={onNo} onYes={() => submit()}>
        <Rich text="<b>Ta fshijmë llogarinë dhe të gjitha të dhënat e tua?</b> Kjo nuk kthehet mbrapa." />
      </ConfirmBox>
      <FormError message={error} />
    </>
  );
}
