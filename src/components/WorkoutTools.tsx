import { useId, useState } from 'react';
import plate from '../assets/bar/plate.webp';
import { formatNumber } from '../lib/text';
import { tapeScale } from '../lib/tape';
import { parseField, shownSet, type DraftExercise, type DraftSet, type LoggedSet, type SetType } from '../lib/training';
import { bars, platesFor } from '../lib/plates';
import { restChoices, type RestChoice } from '../lib/restChoice';
import { partnersOf, toggleSuperset } from '../lib/superset';
import { useUnit, type Unit } from '../lib/units';
import { asDraftSets, warmUpFor } from '../lib/warmUp';
import { t } from '../i18n';
import { Choice, unitOptions } from './Choice';
import { ExerciseName, exerciseName } from './ExerciseName';
import { ExerciseStill } from './ExerciseStill';
import { Pad, padIcons } from './Pad';
import { Sheet } from './Sheet';
import { Tape } from './Tape';

export const LONGEST_NOTE = 300;

const setTypes = [
  { value: 'normal', label: t('Normale') },
  { value: 'warmup', label: t('Ngrohje') },
  { value: 'drop', label: t('Me ulje peshe') },
  { value: 'failure', label: t('Deri në fund') },
] as const;
export const typeTexts: Record<SetType | 'warmup' | 'normal', string> = {
  normal: t('Seri e zakonshme.'),
  warmup: t('E lehtë, para serive të vërteta. Nuk numërohet te rezultatet.'),
  drop: t('Menjëherë pas serisë së fundit, me më pak peshë.'),
  failure: t('Derisa nuk bën dot më asnjë përsëritje.'),
};

/** From no repetition left, which is 10, down to four or more, which is 6. */
const efforts = [10, 9, 8, 7, 6];

interface SetProps {
  title: string;
  exercise: DraftExercise;
  set: DraftSet;
  onChange: (change: Pick<DraftSet, 'type' | 'rpe'>) => void;
  /** Missing when this is the last set. */
  onRemove?: () => void;
  onClose: () => void;
}

/** The kind of one set, how hard it was, and a way to take it out. */
export function SetSheet({ title, exercise: { kind }, set, onChange, onRemove, onClose }: SetProps) {
  const type = set.type ?? 'normal';
  const countsReps = kind === 'weight' || kind === 'reps';
  const question = countsReps ? t('Sa përsëritje të tjera mund të bëje?') : t('Sa e rëndë ishte, nga 10?');
  return (
    <Sheet title={title} className="sheet--workout" onClose={onClose}>
      {kind !== 'clock' && (
        <div>
          <Choice label={t('Lloji i serisë')} hideLabel options={setTypes} value={type} onChange={(value) => onChange({ type: value === 'normal' ? undefined : value, rpe: value === 'warmup' ? undefined : set.rpe })} />
          <p className="muted tool__says" role="status">{typeTexts[type]}</p>
        </div>
      )}
      {type !== 'warmup' && (
        <div className="choice effort" role="group" aria-label={question}>
          <div className="choice__label" aria-hidden="true">{question}</div>
          <div className="choice__options">
            {efforts.map((rpe) => {
              const left = 10 - rpe;
              return (
                <button key={rpe} type="button" aria-pressed={set.rpe === rpe} onClick={() => onChange({ type: set.type, rpe: set.rpe === rpe ? undefined : rpe })}>
                  {countsReps && <b>{left}{left === 4 && '+'}</b>}<small>RPE {rpe}</small>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="form__buttons">
        {onRemove && <button type="button" className="button button--quiet" onClick={onRemove}>{t('Hiqe serinë')}</button>}
        <button type="button" className="button button--accent" onClick={onClose}>{t('Në rregull')}</button>
      </div>
    </Sheet>
  );
}

interface NoteProps {
  exercise: DraftExercise;
  /** What the member wrote the last time. */
  before?: string;
  onChange: (note: string) => void;
  onClose: () => void;
}

export function NoteSheet({ exercise, before, onChange, onClose }: NoteProps) {
  const id = useId();
  return (
    <Sheet title={t('Shënim')} subtitle={<p>{exerciseName(exercise.id, exercise.name)}</p>} className="sheet--workout" onClose={onClose}>
      <div className="field">
        <label htmlFor={id}>{t('Shënimi për këtë ushtrim')}</label>
        <textarea id={id} rows={3} maxLength={LONGEST_NOTE} placeholder={t('p.sh. sediljen te numri 4')} value={exercise.note ?? ''} onChange={(e) => onChange(e.target.value)} />
      </div>
      {before && <p><small className="muted">{t('Herën e kaluar')}</small><br />{before}</p>}
      <div className="form__buttons">
        {before && !exercise.note && <button type="button" className="button button--quiet" onClick={() => onChange(before)}>{t('Përdore prapë')}</button>}
        <button type="button" className="button button--accent" onClick={onClose}>{t('Në rregull')}</button>
      </div>
    </Sheet>
  );
}

/** A weight to slide, starting from the one of the next set that counts. */
function useWeight(exercise: DraftExercise, last?: LoggedSet[]) {
  const [text, setText] = useState(() => {
    const at = exercise.sets.findIndex((s) => s.type !== 'warmup' && !s.done);
    const first = exercise.sets.findIndex((s) => s.type !== 'warmup');
    return shownSet(exercise, at < 0 ? first : at, last).kg ?? '';
  });
  const value = parseField('weight', 'kg', text);
  const unit = useUnit();
  const tape = (
    <Tape
      scale={tapeScale(exercise, 'kg')} text={text} value={value} unit={unit} label={t('Pesha e serisë')}
      format={formatNumber} inputMode="decimal" onChange={setText}
    />
  );
  return { value, unit, tape };
}

interface CalculatorProps {
  exercise: DraftExercise;
  last?: LoggedSet[];
  onClose: () => void;
}

/** Light sets before the heavy ones, worked out from the working weight. */
export function WarmUpSheet({ exercise, last, onAdd, onClose }: CalculatorProps & { onAdd: (sets: DraftSet[]) => void }) {
  const { value, unit, tape } = useWeight(exercise, last);
  const sets = value === null ? [] : warmUpFor(exercise.id, value);
  return (
    <Sheet title={t('Ngrohja')} subtitle={<p>{t('Pesha me të cilën do të punosh:')}</p>} className="sheet--workout" onClose={onClose}>
      <div className="weigh">{tape}</div>
      <ol className="warm-up" aria-live="polite">
        {sets.map(({ weight, reps }) => <li key={weight}><b>{formatNumber(weight)}<small> {unit}</small></b><span>× {reps}</span></li>)}
      </ol>
      {value !== null && sets.length === 0 && <p>{t('Kjo peshë është e lehtë. Mjafton një seri pa peshë.')}</p>}
      <button type="button" className="button button--accent button--big" disabled={!sets.length} onClick={() => onAdd(asDraftSets(sets))}>{t('Shtoji para serive')}</button>
    </Sheet>
  );
}

/** How tall each plate is next to the largest one, and its turn from the blue of the picture. */
const plateLooks: Record<Unit, Record<number, [height: number, turn: number]>> = {
  kg: { 25: [100, 140], 20: [100, 0], 15: [88, 190], 10: [74, -80], 5: [58, 60], 2.5: [46, 140], 1.25: [38, 0] },
  lb: { 45: [100, 0], 35: [90, 190], 25: [78, -80], 10: [62, 60], 5: [48, 0], 2.5: [40, 140] },
};

/** Which plates go on each side of the bar. */
export function PlatesSheet({ exercise, last, onClose }: CalculatorProps) {
  const { value, unit, tape } = useWeight(exercise, last);
  const [bar, setBar] = useState(bars[unit][0]);
  const load = value === null ? null : platesFor(value, bar, unit);
  const side = load?.side ?? [];
  return (
    <Sheet title={t('Disqet')} subtitle={<p>{t('Për secilën anë të shtangës.')}</p>} className="sheet--workout" onClose={onClose}>
      <div className="weigh">{tape}</div>
      <div className="bar" role="img" aria-label={side.length ? side.map((kg) => `${formatNumber(kg)} ${unit}`).join(', ') : t('Vetëm shtanga')}>
        {side.map((kg, i) => {
          const [height, turn] = plateLooks[unit][kg];
          return <span key={i} style={{ zIndex: side.length - i }}><img src={plate} alt="" width="304" height="384" style={{ height: `${height}%`, filter: `hue-rotate(${turn}deg)` }} /><b>{formatNumber(kg)}</b></span>;
        })}
      </div>
      <p role="status">
        {value !== null && !load && t('Shtanga vetë peshon {bar}.', { bar: `${bar}\u00a0${unit}` })}
        {load && !side.length && t('Vetëm shtanga')}
        {load && load.left > 0 && t('Me këto disqe mungojnë {left}.', { left: `${formatNumber(load.left)}\u00a0${unit}` })}
      </p>
      <Choice label={t('Shtanga')} options={bars[unit].map((b) => ({ value: b, label: `${b}\u00a0${unit}` }))} value={bar} onChange={setBar} />
    </Sheet>
  );
}

interface SupersetProps<E> {
  exercises: E[];
  id: string;
  onChange: (exercises: E[]) => void;
  onClose: () => void;
}

/** Chooses the exercises to do in turns with this one. */
export function SupersetSheet<E extends { id: string; name: string; superset?: number }>({ exercises, id, onChange, onClose }: SupersetProps<E>) {
  const own = exercises.find((e) => e.id === id)!;
  const partners = partnersOf(exercises, own);
  return (
    <Sheet title={t('Superseri')} subtitle={<p>{t('Një seri nga secili, pa pushim mes tyre.')}</p>} className="sheet--workout" onClose={onClose}>
      <p>{t('{name} bashkë me:', { name: exerciseName(own.id, own.name) })}</p>
      <ul className="add__list">
        {exercises.filter((e) => e !== own).map((e) => {
          const on = partners.includes(e);
          return (
            <li key={e.id}>
              <ExerciseStill id={e.id} />
              <span><b><ExerciseName id={e.id} name={e.name} /></b></span>
              <button type="button" aria-pressed={on} aria-label={t('Bashkë me: {name}', { name: exerciseName(e.id, e.name) })} onClick={() => onChange(toggleSuperset(exercises, id, e.id))}>{on ? '✓' : '+'}</button>
            </li>
          );
        })}
      </ul>
      <button type="button" className="button button--accent button--big" onClick={onClose}>{t('Në rregull')}</button>
    </Sheet>
  );
}

const restNames = (choice: RestChoice) => (choice === 'plan' ? t('Sipas planit') : choice === 0 ? t('Pa orë') : choice < 120 ? `${choice}\u00a0s` : `${choice / 60}\u00a0min`);

interface SettingsProps {
  rest: RestChoice;
  onRest: (value: RestChoice) => void;
  unit: Unit;
  onUnit: (unit: Unit) => void;
  /** Opens the kinds of sound. */
  onSound: () => void;
  soundOn: boolean;
  onClose: () => void;
}

/** The rest clock, its sound and the unit. They stay on this device. */
export function WorkoutSettings({ rest, onRest, unit, onUnit, onSound, soundOn, onClose }: SettingsProps) {
  return (
    <Sheet title={t('Cilësimet')} className="sheet--workout" onClose={onClose}>
      <Choice label={t('Pushimi mes serive')} options={restChoices.map((value) => ({ value, label: restNames(value) }))} value={rest} onChange={onRest} />
      <Choice label={t('Peshat')} options={unitOptions} value={unit} onChange={onUnit} />
      <button type="button" className="button button--quiet" aria-haspopup="dialog" onClick={onSound}>{soundOn ? t('Zëri në fund të pushimit') : t('Zëri në fund të pushimit: pa zë')}</button>
    </Sheet>
  );
}

export interface ToolsProps {
  exercise: DraftExercise;
  /** Rounds belong to the program, so nothing in them is taken apart. */
  inRound: boolean;
  barbell: boolean;
  noteWaits: boolean;
  canAdd: boolean;
  others: boolean;
  onOpen: (tool: Tool) => void;
  onClose: () => void;
}
export type Tool = 'set' | 'warmup' | 'plates' | 'note' | 'superset' | 'add' | 'remove' | 'settings';

/** Everything that a beginner can leave closed. */
export function ToolsSheet({ exercise, inRound, barbell, noteWaits, canAdd, others, onOpen, onClose }: ToolsProps) {
  const tool = (name: Tool, label: string, icon: string, waiting?: boolean) => <Pad key={name} label={label} icon={icon} waiting={waiting} aria-haspopup="dialog" onClick={() => onOpen(name)} />;
  return (
    <Sheet title={t('Mjetet')} className="sheet--workout" onClose={onClose}>
      <div className="pads">
        {tool('set', t('Kjo seri'), padIcons.set)}
        {exercise.kind === 'weight' && !inRound && tool('warmup', t('Ngrohja'), padIcons.flame)}
        {barbell && tool('plates', t('Disqet'), padIcons.plates)}
        {tool('note', t('Shënim'), padIcons.pen, noteWaits)}
        {!inRound && others && exercise.kind !== 'clock' && tool('superset', t('Superseri'), padIcons.link)}
        {canAdd && !inRound && tool('add', t('Shto ushtrim'), padIcons.plus)}
        {!inRound && tool('remove', t('Hiq ushtrimin'), padIcons.minus)}
        {tool('settings', t('Pushimi, kg, zëri'), padIcons.sliders)}
      </div>
    </Sheet>
  );
}
