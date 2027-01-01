import { useState, type ReactNode } from 'react';
import { deleteSleepNote, saveSleepNote } from '../account/sleep';
import { useSubmit } from '../account/useSubmit';
import { weekdays } from '../data/plans';
import { addDays, formatDate, todayIso, weekdayOf } from '../lib/date';
import { clockOf, lengthText, minutesOf, moveClock, napTimes, nightTimes, nowLocal, readClock, sleepProblem, wokeOn, type Feeling, type SleepNote } from '../lib/sleep';
import { offerUndo } from '../account/undo';
import { t } from '../i18n';
import { Choice } from './Choice';
import { ConfirmBox } from './ConfirmBox';
import { Checkbox, FormError } from './FormParts';
import { Rich } from './Rich';
import { Sheet } from './Sheet';

/** A time in steps of 15 minutes, which can also be typed. Always 24 hours, which the browser's own time field does not promise. */
function ClockStepper({ name, value, onChange }: { name: string; value: string; onChange: (value: string) => void }) {
  /** What is being typed, until it is a full time. */
  const [typed, setTyped] = useState<string | null>(null);
  const type = (text: string) => {
    setTyped(text);
    const time = readClock(text);
    if (time) onChange(time);
  };
  return (
    <div className="stepper stepper--clock" role="group" aria-label={name}>
      <span aria-hidden="true">{name}</span>
      <button type="button" aria-label={t('{name}, më herët', { name })} onClick={() => onChange(moveClock(value, -15))}>−</button>
      <input inputMode="numeric" autoComplete="off" maxLength={5} aria-label={name} value={typed ?? value} onFocus={(e) => e.target.select()} onChange={(e) => type(e.target.value)} onBlur={() => setTyped(null)} />
      <button type="button" aria-label={t('{name}, më vonë', { name })} onClick={() => onChange(moveClock(value, 15))}>+</button>
    </div>
  );
}

const feelings = [
  { value: 'good', label: t('Mirë') },
  { value: 'okay', label: t('Disi') },
  { value: 'bad', label: t('Keq') },
] as const satisfies readonly { value: Feeling; label: string }[];

interface SheetProps {
  /** The note that is changed, or null for a new one. */
  saved: SleepNote | null;
  /** Gets the saved note, or null when it was deleted. */
  onSaved: (note: SleepNote | null) => Promise<void>;
  onClose: () => void;
}

/** One night. `day` is the day of waking up, and `first` the clock times to start with. */
export function NightSheet({ day, saved, first, onSaved, onClose }: SheetProps & { day: string; first: readonly [asleep: string, awake: string] }) {
  const [asleep, setAsleep] = useState(first[0]);
  const [awake, setAwake] = useState(first[1]);
  const [feeling, setFeeling] = useState<Feeling | null>(saved?.feeling ?? null);
  const [slow, setSlow] = useState(saved?.slow_start ?? false);
  const [id] = useState(() => saved?.id ?? crypto.randomUUID());
  const times = nightTimes(day, asleep, awake);
  return (
    <NoteSheet
      title={day === todayIso() ? t('Si fjete mbrëmë?') : t('Si fjete?')} subtitle={`${weekdays[weekdayOf(day)]}, ${formatDate(day)}`}
      note={{ id, kind: 'night', ...times, feeling, slow_start: slow }} {...{ saved, onSaved, onClose }}
    >
      <div>
        <ClockStepper name={t('Më zuri gjumi')} value={asleep} onChange={setAsleep} />
        <ClockStepper name={t('U zgjova')} value={awake} onChange={setAwake} />
        <p className="sleep-total" role="status"><b>{lengthText(minutesOf(times))}</b></p>
      </div>
      <div className="thirds"><Choice label={t('Si u ndjeve kur u zgjove?')} options={feelings} value={feeling} onChange={setFeeling} /></div>
      <Checkbox checked={slow} onChange={(e) => setSlow(e.target.checked)}>{t('Më mori shumë kohë të më zinte gjumi')}</Checkbox>
    </NoteSheet>
  );
}

const napLengths = [10, 20, 30, 45, 60, 90].map((value) => ({ value, label: String(value) }));

/** The last quarter of an hour in which a nap of 20 minutes could have started, but not after 14:00. */
function usualNap(): string {
  const now = clockOf(nowLocal());
  if (now >= '14:30') return '14:00';
  return now < '00:45' ? '00:00' : moveClock(moveClock(now, -15), -15);
}

export function NapSheet({ saved, onSaved, onClose }: SheetProps) {
  const today = todayIso();
  const [day, setDay] = useState(saved ? saved.started_at.slice(0, 10) : today);
  const [from, setFrom] = useState(saved ? clockOf(saved.started_at) : usualNap);
  const [minutes, setMinutes] = useState(saved ? minutesOf(saved) : 20);
  const [id] = useState(() => saved?.id ?? crypto.randomUUID());
  return (
    <NoteSheet
      title={t('Gjumë dite')} subtitle={saved ? `${weekdays[weekdayOf(wokeOn(saved))]}, ${formatDate(wokeOn(saved))}` : undefined}
      note={{ id, kind: 'nap', ...napTimes(day, from, minutes), feeling: null, slow_start: false }} {...{ saved, onSaved, onClose }}
    >
      {!saved && <div className="halves-choice"><Choice label={t('Kur fjete?')} options={[{ value: today, label: t('Sot') }, { value: addDays(today, -1), label: t('Dje') }]} value={day} onChange={setDay} /></div>}
      <ClockStepper name={t('Fillova në')} value={from} onChange={setFrom} />
      <div className="thirds sixths"><Choice label={t('Sa minuta fjete?')} options={napLengths} value={minutes} onChange={setMinutes} /></div>
    </NoteSheet>
  );
}

interface NoteSheetProps extends Omit<SheetProps, 'saved'> {
  title: string;
  subtitle?: string;
  note: SleepNote;
  /** The note as it is in the database, or null for a new one. */
  saved: SleepNote | null;
  children: ReactNode;
}

/** What a night and a nap share: saving, deleting and wrong times. */
function NoteSheet({ title, subtitle, note, saved, onSaved, onClose, children }: NoteSheetProps) {
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const save = useSubmit(async () => {
    const found = sleepProblem(note, nowLocal());
    setProblem(found);
    if (found) return;
    await saveSleepNote(note);
    await onSaved(note);
    onClose();
  });
  const remove = useSubmit(async () => {
    if (!saved) return;
    await deleteSleepNote(saved.id);
    await onSaved(null);
    onClose();
    offerUndo(t('Shënimi u fshi'), formatDate(wokeOn(saved)), () => saveSleepNote(saved));
  });
  return (
    <Sheet title={title} subtitle={subtitle && <p>{subtitle}</p>} keepOpen className="sheet--sleep" onClose={onClose}>
      {deleting ? (
        <>
          <ConfirmBox label={t('Fshije shënimin')} no={t('Jo, mbaje')} yes={remove.busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={remove.busy} onNo={() => setDeleting(false)} onYes={() => remove.submit()}>
            <Rich text="<b>Ta fshijmë këtë shënim?</b> Pastaj ke pak sekonda për ta kthyer." />
          </ConfirmBox>
          <FormError message={remove.error} />
        </>
      ) : (
        <form className="sleep-form" onSubmit={save.submit}>
          {children}
          <FormError message={problem ?? save.error} />
          <div className="form__buttons">
            {saved && <button type="button" className="button button--quiet" onClick={() => setDeleting(true)}>{t('Fshije shënimin')}</button>}
            <button className="button button--accent" disabled={save.busy}>{save.busy ? t('Po ruhet…') : t('Ruaj')}</button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
