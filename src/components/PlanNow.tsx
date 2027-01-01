import { useState } from 'react';
import { saveOwnProgram } from '../account/data';
import { useSubmit } from '../account/useSubmit';
import { addDays, todayIso } from '../lib/date';
import { phaseNames, planWeekOf, repsIn } from '../lib/ownPlan';
import type { OwnProgram } from '../lib/ownProgram';
import { toast } from '../lib/toast';
import { t } from '../i18n';
import { FormError } from './FormParts';
import { PlanStrip } from './PlanStrip';
import { phaseText } from './PlanSheets';
import { Sheet } from './Sheet';

/** Where the member stands in the weeks of their plan, and a way to repeat a week or begin again. Nothing for a program without phases. */
export function PlanNow({ own, careful, reload }: { own: OwnProgram; careful: boolean; reload: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const { plan, started_on } = own;
  const today = todayIso();
  const now = planWeekOf(plan, started_on, today);
  const start = useSubmit(async () => { await saveOwnProgram(own.id, { started_on: today }); await reload(); setOpen(false); toast({ look: 'saved', title: t('Plani nisi nga java 1') }); });
  const repeat = useSubmit(async () => { await saveOwnProgram(own.id, { started_on: addDays(started_on ?? today, 7) }); await reload(); setOpen(false); toast({ look: 'saved', title: t('Java përsëritet') }); });
  if (!plan || !now) return null;
  const busy = start.busy || repeat.busy;
  return (
    <>
      <button type="button" className="plan-now" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <b>{now === 'over' ? t('Plani mbaroi') : t('Java {week} nga {weeks}', { week: now.week, weeks: now.weeks })}<small>{now === 'over' ? t('Nise prapë ose zgjidh një tjetër') : phaseNames[now.phase.kind]}</small></b>
        <PlanStrip plan={plan} now={now} />
      </button>
      {open && (
        <Sheet title={now === 'over' ? t('Plani mbaroi') : t('Java {week} nga {weeks}', { week: now.week, weeks: now.weeks })} onClose={() => setOpen(false)}>
          <PlanStrip plan={plan} now={now} />
          {now !== 'over' && <p>{t('Këtë javë: {what}.', { what: phaseText(careful ? { ...now.phase, sets: Math.min(0, now.phase.sets), reps: repsIn(now.phase, true) } : now.phase, own.days.some((d) => d.exercises.some((e) => e.rule?.kind === 'percent'))) })}</p>}
          <FormError message={start.error ?? repeat.error} />
          <div className="form__buttons">
            {now !== 'over' && now.week > 1 && <button type="button" className="button button--quiet" disabled={busy} onClick={() => repeat.submit()}>{t('Përsërit javën e kaluar')}</button>}
            <button type="button" className="button button--quiet" disabled={busy} onClick={() => start.submit()}>{t('Nise nga java 1')}</button>
          </div>
        </Sheet>
      )}
    </>
  );
}
