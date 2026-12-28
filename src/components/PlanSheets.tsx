import { useState, type FormEvent } from 'react';
import { MOST_PHASES, longWithoutRest, newPhase, offersPhase, percentIn, phaseKinds, phaseLimits, phaseNames, readyPlans, weeksOf, type OwnPlan, type Phase, type PhaseKind } from '../lib/ownPlan';
import { LONGEST_FOLDER, LONGEST_NAME, infoOf, isHeld, loggingOf, ownLimits, type OwnExercise } from '../lib/ownProgram';
import { estimatedMax, percentLimits, ruleKind, ruleNames, rulesFor, type Rule } from '../lib/ownRules';
import type { Stage } from '../lib/program';
import { formatNumber } from '../lib/text';
import { toKg, useUnit, weightText, type Unit } from '../lib/units';
import { existingKg } from '../lib/weights';
import { t } from '../i18n';
import { Choice } from './Choice';
import { exerciseName } from './ExerciseName';
import { Checkbox, Field } from './FormParts';
import { KgTape } from './KgTape';
import { Stepper } from './OwnSheets';
import { PlanStrip } from './PlanStrip';
import { Sheet } from './Sheet';

/** Increases to choose from, in the unit of the member. */
const steps: Record<Unit, number[]> = { kg: [1, 2.5, 5, 10], lb: [2.5, 5, 10, 20] };
const mores = { reps: [1, 2], seconds: [5, 10] };
const says: Record<Rule['kind'] | 'auto', string> = {
  auto: t('Trupi365 e propozon peshën sipas dy stërvitjeve të fundit dhe si u ndjeve.'),
  linear: t('Pesha rritet kur i bën të gjitha përsëritjet në çdo seri. Pas tri herëve pa ia dalë, ulet 10%.'),
  percent: t('Pesha llogaritet nga maksimumi yt për një përsëritje.'),
  more: t('Shtohet pak kur e arrin numrin në çdo seri.'),
  none: t('Nuk propozohet asgjë. Shfaqet vetëm hera e kaluar.'),
};

interface RuleProps {
  exercise: OwnExercise;
  /** The typed maximum in kilograms. */
  max: number | null;
  stage: Stage;
  onChange: (rule: Rule | undefined) => void;
  onMax: (kg: number | null) => void;
  onClose: () => void;
}

/** How one exercise gets harder over the weeks. */
export function RuleSheet({ exercise: { id, rule, amount }, max, stage, onChange, onMax, onClose }: RuleProps) {
  const unit = useUnit();
  const weight = loggingOf(id).kind === 'weight';
  const kind = ruleKind(rule, weight);
  const estimate = estimatedMax(id, stage.training);
  const held = isHeld(id);
  const [low, high = low] = amount;
  const pick = (next: Rule['kind'] | 'auto') => onChange({
    auto: undefined,
    none: weight ? { kind: 'none' } as const : undefined,
    linear: { kind: 'linear', step: toKg(steps[unit][1]) } as const,
    percent: { kind: 'percent', percent: 75 } as const,
    more: { kind: 'more', step: mores[held ? 'seconds' : 'reps'][0], most: Math.max(high, Math.round(low * 1.5)) } as const,
  }[next]);
  return (
    <Sheet title={t('Si rritet')} subtitle={<p className="muted">{exerciseName(id, infoOf(id).name)}</p>} className="sheet--rule" onClose={onClose}>
      <Choice label={t('Si rritet')} hideLabel options={rulesFor(weight).map((value) => ({ value, label: ruleNames[value] }))} value={kind} onChange={pick} />
      <p className="muted" role="status">{says[kind]}</p>
      {rule?.kind === 'linear' && (
        <>
          <Choice label={t('Çdo herë shto')} options={steps[unit].map((s) => ({ value: toKg(s), label: `+${formatNumber(s)}\u00a0${unit}` }))} value={rule.step} onChange={(step) => onChange({ ...rule, step })} />
          <div className="choice__label">{t('Pesha e parë')}</div>
          <KgTape id={id} value={rule.start ?? null} label={t('Pesha e parë')} onChange={(start) => onChange(start === null ? { kind: 'linear', step: rule.step } : { ...rule, start })} />
        </>
      )}
      {rule?.kind === 'percent' && (
        <>
          <Stepper name={t('Përqindja')} value={rule.percent} limits={percentLimits} show={(n) => `${formatNumber(n)}%`} onChange={(percent) => onChange({ ...rule, percent })} />
          <MaxField id={id} max={max} estimate={estimate} onMax={onMax} />
          {(max ?? estimate) && <p role="status">{t('Pesha: {kg}', { kg: weightText(existingKg(id, ((max ?? estimate)! * rule.percent) / 100) ?? 0) })}</p>}
        </>
      )}
      {rule?.kind === 'more' && (
        <>
          <Choice label={t('Çdo herë shto')} options={mores[held ? 'seconds' : 'reps'].map((s) => ({ value: s, label: held ? `+${s}\u00a0s` : t('+{count} përsëritje', { count: s }) }))} value={rule.step} onChange={(step) => onChange({ ...rule, step })} />
          <Stepper name={t('deri në')} value={rule.most} limits={held ? ownLimits.seconds : ownLimits.reps} onChange={(most) => onChange({ ...rule, most: Math.max(low, most) })} />
        </>
      )}
      <button type="button" className="button button--accent button--big own__done" onClick={onClose}>{t('Në rregull')}</button>
    </Sheet>
  );
}

/** The heaviest weight for one repetition: typed, or the estimate from the workouts. */
export function MaxField({ id, max, estimate, onMax }: { id: string; max: number | null; estimate: number | null; onMax: (kg: number | null) => void }) {
  // Going back to the estimate shows it on the tape.
  const [turn, setTurn] = useState(0);
  return (
    <div className="max-field">
      <div className="choice__label">{t('Maksimumi për një përsëritje')}</div>
      <KgTape key={turn} id={id} value={max ?? estimate} label={t('Maksimumi për një përsëritje')} onChange={onMax} />
      {max !== null && estimate !== null
        ? <button type="button" className="button button--quiet button--small" onClick={() => { onMax(null); setTurn(turn + 1); }}>{t('Përdor vlerësimin, {kg}', { kg: weightText(estimate) })}</button>
        : <p className="muted">{max !== null ? t('E ke shkruar vetë.') : estimate !== null ? t('Vlerësim nga stërvitjet e 12 javëve të fundit.') : t('Rrëshqit te pesha që mund ta ngresh një herë.')}</p>}
    </div>
  );
}

interface NameProps {
  name: string;
  folder: string;
  /** The folders the member already has. */
  folders: string[];
  busy?: boolean;
  onSave: (name: string, folder: string) => void;
  onClose: () => void;
}

/** The name of a program and the folder it is kept in. */
export function ProgramNameSheet({ folders, busy, onSave, onClose, ...now }: NameProps) {
  const [name, setName] = useState(now.name);
  const [folder, setFolder] = useState(now.folder);
  const submit = (event: FormEvent) => { event.preventDefault(); onSave(name.trim(), folder.trim()); };
  return (
    <Sheet title={t('Emri dhe dosja')} keepOpen onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label={t('Emri i programit')} value={name} maxLength={LONGEST_NAME} placeholder={t('Programi im')} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        <Field label={t('Dosja')} value={folder} maxLength={LONGEST_FOLDER} placeholder={t('Pa dosje')} autoComplete="off" onChange={(e) => setFolder(e.target.value)} />
        {folders.length > 0 && (
          <div className="choice" role="group" aria-label={t('Dosjet e tua')}>
            <div className="choice__options">{folders.map((f) => <button key={f} type="button" aria-pressed={f === folder} onClick={() => setFolder(f === folder ? '' : f)}>{f}</button>)}</div>
          </div>
        )}
        <div className="form__buttons"><button className="button button--accent" disabled={busy}>{busy ? t('Po ruhet…') : t('Në rregull')}</button></div>
      </form>
    </Sheet>
  );
}

interface PlanProps {
  plan: OwnPlan | null;
  stage: Stage;
  /** Two or more days have a workout with the same name. */
  repeats: boolean;
  /** Some exercises have a percentage of the maximum. */
  percents: boolean;
  onChange: (plan: OwnPlan | null) => void;
}

/** The weeks of a program: phases one after the other, or the same week again and again. */
export function PlanCard({ plan, stage, repeats, percents, onChange }: PlanProps) {
  const [open, setOpen] = useState<number | null>(null);
  const phases = plan?.phases ?? [];
  const set = (next: Phase[], turns = plan?.turns) => onChange(next.length || turns ? { phases: next, ...(turns && { turns }) } : null);
  const setPhase = (at: number, phase: Phase) => set(phases.map((p, i) => (i === at ? phase : p)));
  const kinds = (Object.keys(phaseKinds) as PhaseKind[]).filter((kind) => offersPhase(kind, stage));
  const ready = readyPlans.filter((p) => p.phases.every((phase) => offersPhase(phase.kind, stage)));
  const hard = longWithoutRest(phases);
  const shown = open === null ? undefined : phases[open];
  return (
    <section className="card plan" aria-label={t('Plani i javëve')}>
      <div className="own__top">
        <div>
          <h2>{phases.length ? t('Plani: {weeks} javë', { weeks: weeksOf(phases) }) : t('Plani i javëve')}</h2>
          {!phases.length && <p className="muted">{t('Tani përsëritet e njëjta javë. Me faza, seritë dhe përsëritjet ndryshojnë vetë.')}</p>}
        </div>
        {phases.length > 0 && <button type="button" className="button button--quiet" onClick={() => set([])}>{t('Hiqe planin')}</button>}
      </div>
      {phases.length > 0 ? (
        <>
          <PlanStrip plan={plan!} now={null} />
          <ol className="plan__phases">
            {phases.map((phase, i) => (
              <li key={i} data-kind={phase.kind}>
                <button type="button" className="plan__phase" aria-haspopup="dialog" onClick={() => setOpen(i)}>
                  <b>{phaseNames[phase.kind]}</b><small>{phaseText(phase, percents)}</small><span className="visually-hidden">{t('Ndrysho')}</span>
                </button>
                <Stepper name={t('Javë')} value={phase.weeks} limits={phaseLimits.weeks} onChange={(weeks) => setPhase(i, { ...phase, weeks })} />
              </li>
            ))}
          </ol>
          {hard && <p className="own__flag is-low">{t('{weeks} javë radhazi pa një të lehtë. Trupi forcohet kur pushon.', { weeks: hard })}</p>}
          {phases.length < MOST_PHASES && (
            <div className="choice" role="group" aria-label={t('Shto fazë')}>
              <div className="choice__label" aria-hidden="true">{t('Shto fazë')}</div>
              <div className="choice__options">{kinds.map((kind) => <button key={kind} type="button" onClick={() => set([...phases, newPhase(kind)])}>+ {phaseNames[kind]}</button>)}</div>
            </div>
          )}
        </>
      ) : (
        <div className="plan__ready">
          {ready.map((p) => <button key={p.id} type="button" onClick={() => set(p.phases)}><b>{p.name}</b><small>{t('{weeks} javë', { weeks: weeksOf(p.phases) })}</small><PlanStrip plan={{ phases: p.phases }} now={null} /></button>)}
        </div>
      )}
      {(repeats || plan?.turns) && <Checkbox checked={plan?.turns === true} onChange={(e) => set(phases, e.target.checked ? true : undefined)}>{t('Stërvitjet ndërrohen me radhë: A, B, A, pastaj B, A, B.')}</Checkbox>}
      {shown && open !== null && (
        <PhaseSheet
          phase={shown} percents={percents} at={open} count={phases.length} onChange={(phase) => setPhase(open, phase)} onClose={() => setOpen(null)}
          onMove={(by) => { const next = phases.filter((_, i) => i !== open); next.splice(open + by, 0, shown); set(next); setOpen(open + by); }}
          onRemove={() => { set(phases.filter((_, i) => i !== open)); setOpen(null); }}
        />
      )}
    </section>
  );
}

const signed = (n: number) => (n > 0 ? `+${formatNumber(n)}` : n < 0 ? `−${formatNumber(-n)}` : '0');

/** What a phase changes: "8–12 përsëritje, −1 seri". */
export function phaseText(phase: Phase, percents: boolean): string {
  const { reps, sets, percent, weeks } = phase;
  const [from, to] = [percentIn(phase, 0), percentIn(phase, weeks - 1)];
  return [
    reps && t('{reps} përsëritje', { reps: reps[0] === reps[1] ? reps[0] : `${reps[0]}–${reps[1]}` }),
    sets !== 0 && t('{sets} seri', { sets: signed(sets) }),
    percents && percent && (from || to) && (from === to ? `${signed(from)}%` : t('{from}% deri {to}%', { from: signed(from), to: signed(to) })),
  ].filter(Boolean).join(', ') || t('Si në program');
}

interface PhaseProps {
  phase: Phase;
  percents: boolean;
  at: number;
  count: number;
  onChange: (phase: Phase) => void;
  onMove: (by: 1 | -1) => void;
  onRemove: () => void;
  onClose: () => void;
}

function PhaseSheet({ phase, percents, at, count, onChange, onMove, onRemove, onClose }: PhaseProps) {
  const { kind, sets, reps, percent = [0, 0] } = phase;
  const change = (part: Partial<Phase>) => onChange({ ...phase, ...part });
  const [least, most] = phaseLimits.reps;
  const percentText = (n: number) => `${signed(n)}%`;
  return (
    <Sheet title={phaseNames[kind]} className="sheet--phase" onClose={onClose}>
      <div className="steppers">
        <Stepper name={t('Seri')} value={sets} limits={phaseLimits.sets} show={signed} onChange={(n) => change({ sets: n })} />
        {reps && <Stepper name={t('Përsëritje, nga')} value={reps[0]} limits={phaseLimits.reps} onChange={(n) => change({ reps: [Math.max(least, n), Math.max(n, reps[1])] })} />}
        {reps && <Stepper name={t('deri në')} value={reps[1]} limits={phaseLimits.reps} onChange={(n) => change({ reps: [Math.min(n, reps[0]), Math.min(most, n)] })} />}
        {percents && <Stepper name={t('Përqindja, java e parë')} value={percent[0]} limits={phaseLimits.percent} show={percentText} onChange={(n) => change({ percent: [n, percent[1]] })} />}
        {percents && <Stepper name={t('Përqindja, java e fundit')} value={percent[1]} limits={phaseLimits.percent} show={percentText} onChange={(n) => change({ percent: [percent[0], n] })} />}
      </div>
      <Checkbox checked={!reps} onChange={(e) => onChange(e.target.checked ? { ...phase, reps: undefined } : { ...phase, reps: phaseKinds[kind].start.reps ?? [8, 12] })}>{t('Përsëritjet mbeten si në program')}</Checkbox>
      <div className="own__moves">
        <button type="button" className="button button--quiet" disabled={at === 0} onClick={() => onMove(-1)}>{t('Më herët')}</button>
        <button type="button" className="button button--quiet" disabled={at === count - 1} onClick={() => onMove(1)}>{t('Më vonë')}</button>
        <button type="button" className="button button--quiet" onClick={onRemove}>{t('Hiqe')}</button>
      </div>
      <button type="button" className="button button--accent button--big own__done" onClick={onClose}>{t('Në rregull')}</button>
    </Sheet>
  );
}
