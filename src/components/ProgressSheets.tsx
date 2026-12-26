import { useState } from 'react';
import { Link } from 'react-router';
import { updateProfile, type Account } from '../account/data';
import { goals, type Profile } from '../account/options';
import { useSubmit } from '../account/useSubmit';
import { useUserId } from '../account/useUserId';
import { deleteWeightNote, saveWeightNote } from '../account/weights';
import { WEIGHT_PROBLEM, parseWeight } from '../lib/body';
import { addDays, formatDate, todayIso } from '../lib/date';
import { lowestTarget, targetRule, type WeightNote } from '../lib/goal';
import { formatNumber } from '../lib/text';
import { t } from '../i18n';
import { Choice } from './Choice';
import { ConfirmBox } from './ConfirmBox';
import { DateField } from './DateField';
import { EditForm } from './EditForm';
import { Field, FormError } from './FormParts';
import { Rich } from './Rich';
import { Sheet } from './Sheet';

/** The goal with its date, and the weight to aim for when the goal is to lose some. */
export function GoalSheet({ profile, health, reload, onClose }: { profile: Profile; health: Account['health']; reload: () => Promise<void>; onClose: () => void }) {
  const userId = useUserId();
  const today = todayIso();
  const [goal, setGoal] = useState(profile.goal);
  // A date that has passed can't be chosen again.
  const [date, setDate] = useState(profile.target_date && profile.target_date >= today ? profile.target_date : null);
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
  const save = () => updateProfile(userId, { goal, target_date: date, ...(asked && { target_weight_kg: parseWeight(target) }) });

  return (
    <Sheet title={t('Qëllimi yt')} keepOpen className="sheet--goal" onClose={onClose}>
      <EditForm {...{ check, save, reload }} close={onClose}>
        <Choice label={t('Çfarë dëshiron më shumë?')} options={goals} value={goal} onChange={setGoal} />
        <DateField label={t('Deri kur? (nëse ke një datë)')} min={today} value={date} onChange={setDate} />
        {asked && <Field label={t('Pesha që synon (kg)')} hint={t('Mund ta lësh bosh.')} inputMode="decimal" autoComplete="off" maxLength={6} value={target} onChange={(e) => setTarget(e.target.value)} />}
        {goal === 'weight' && rule === 'height' && <p className="muted"><Rich text={'Për ta vendosur peshën që synon, shkruaje së pari gjatësinë te "Profili im".'} /> <Link to="/profili#une">{t('Hape')}</Link></p>}
        {goal === 'weight' && rule === 'no' && <p className="muted">{t('Tani për tani nuk vendosim peshë për të synuar. Për ushqimin dhe peshën fol me mjekun.')}</p>}
      </EditForm>
    </Sheet>
  );
}

interface WeightProps {
  /** The note that is changed, or null for a new one. */
  saved: WeightNote | null;
  /** The newest note, whose weight is a good first guess. */
  last: WeightNote | null;
  onSaved: () => Promise<void>;
  onClose: () => void;
}

export function WeightSheet({ saved, last, onSaved, onClose }: WeightProps) {
  const today = todayIso();
  const [day, setDay] = useState(saved?.noted_on ?? today);
  const guess = saved ?? last;
  const [text, setText] = useState(guess ? formatNumber(guess.kg) : '');
  const [deleting, setDeleting] = useState(false);
  const remove = useSubmit(async () => {
    await deleteWeightNote(saved!);
    await onSaved();
    onClose();
  });
  return (
    <Sheet title={t('Shëno peshën')} subtitle={saved && <p>{formatDate(saved.noted_on)}</p>} keepOpen onClose={onClose}>
      {deleting ? (
        <>
          <ConfirmBox label={t('Fshije shënimin')} no={t('Jo, mbaje')} yes={remove.busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={remove.busy} onNo={() => setDeleting(false)} onYes={() => remove.submit()}>
            <Rich text="<b>Ta fshijmë këtë shënim?</b> Kjo nuk kthehet mbrapa." />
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
