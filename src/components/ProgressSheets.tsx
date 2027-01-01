import { useState } from 'react';
import { useSubmit } from '../account/useSubmit';
import { deleteWeightNote, saveWeightNote } from '../account/weights';
import { WEIGHT_PROBLEM, parseWeight } from '../lib/body';
import { addDays, formatDate, todayIso } from '../lib/date';
import type { WeightNote } from '../lib/goal';
import { formatNumber } from '../lib/text';
import { offerUndo } from '../account/undo';
import { t } from '../i18n';
import { Choice } from './Choice';
import { ConfirmBox } from './ConfirmBox';
import { EditForm } from './EditForm';
import { Field, FormError } from './FormParts';
import { Rich } from './Rich';
import { Sheet } from './Sheet';

interface WeightProps {
  /** The note that is changed, or null for a new one. */
  saved: WeightNote | null;
  /** The weight that a new note starts with. */
  first: string;
  onSaved: () => Promise<void>;
  onClose: () => void;
}

export function WeightSheet({ saved, first, onSaved, onClose }: WeightProps) {
  const today = todayIso();
  const [day, setDay] = useState(saved?.noted_on ?? today);
  const [text, setText] = useState(saved ? formatNumber(saved.kg) : first);
  const [deleting, setDeleting] = useState(false);
  const remove = useSubmit(async () => {
    await deleteWeightNote(saved!);
    await onSaved();
    onClose();
    offerUndo(t('Shënimi u fshi'), formatDate(saved!.noted_on), () => saveWeightNote(saved!));
  });
  return (
    <Sheet title={t('Shëno peshën')} subtitle={saved && <p>{formatDate(saved.noted_on)}</p>} keepOpen onClose={onClose}>
      {deleting ? (
        <>
          <ConfirmBox label={t('Fshije shënimin')} no={t('Jo, mbaje')} yes={remove.busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={remove.busy} onNo={() => setDeleting(false)} onYes={() => remove.submit()}>
            <Rich text="<b>Ta fshijmë këtë shënim?</b> Pastaj ke pak sekonda për ta kthyer." />
          </ConfirmBox>
          <FormError message={remove.error} />
        </>
      ) : (
        <EditForm check={() => (parseWeight(text) === null ? WEIGHT_PROBLEM : null)} save={() => saveWeightNote({ noted_on: day, kg: parseWeight(text)! })} reload={onSaved} close={onClose}>
          <Field label={t('Pesha (kg)')} inputMode="decimal" autoComplete="off" required maxLength={6} value={text} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} />
          {saved
            ? <button type="button" className="button button--quiet" onClick={() => setDeleting(true)}>{t('Fshije shënimin')}</button>
            : <Choice label={t('Kur u peshove?')} options={[{ value: today, label: t('Sot') }, { value: addDays(today, -1), label: t('Dje') }]} value={day} onChange={setDay} />}
          <p className="muted">{t('Mjafton një herë në javë, në mëngjes para se të hash. Pesha lëviz nga dita në ditë, prandaj shiko vijën, jo një numër.')}</p>
        </EditForm>
      )}
    </Sheet>
  );
}
