import { useEffect, useRef, type KeyboardEvent } from 'react';
import { formatNumber } from '../lib/text';
import { parseField } from '../lib/training';
import { stepWeight, weightChoices } from '../lib/weights';
import { useUnit } from '../lib/units';
import { t } from '../i18n';

interface Props {
  id: string;
  exerciseId: string;
  /** The set it belongs to, such as "Seria 1". */
  name: string;
  value: string;
  optional: boolean;
  onChange: (value: string) => void;
  onClose: () => void;
}

/** Common weights to tap, with plus, minus and a field for any other weight. */
export function WeightPicker({ id, exerciseId, name, value, optional, onChange, onClose }: Props) {
  const unit = useUnit();
  const box = useRef<HTMLDivElement>(null);
  const current = parseField('weight', 'kg', value);
  // The choices stay in place while plus and minus change the weight.
  const opened = useRef(current);
  const choices = weightChoices(exerciseId, opened.current);

  useEffect(() => { box.current?.scrollIntoView({ block: 'nearest' }); }, []);

  const choose = (text: string) => {
    onChange(text);
    onClose();
  };
  const closeOnEnter = (e: KeyboardEvent) => {
    if (e.key !== 'Enter') return;
    // Closing moves the focus to the weight button, and the same key press would open it again.
    e.preventDefault();
    onClose();
  };
  const step = (direction: 1 | -1) => {
    const next = stepWeight(exerciseId, current, direction);
    if (next !== null) onChange(formatNumber(next));
  };

  return (
    <div ref={box} id={id} className="weights" role="group" aria-label={t('{name}, zgjidh peshën', { name })} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
      <div className="weights__exact">
        <button type="button" aria-label={t('Më pak')} disabled={stepWeight(exerciseId, current, -1) === null} onClick={() => step(-1)}>−</button>
        <label>
          <input
            value={value} inputMode="decimal" autoComplete="off" enterKeyHint="done" maxLength={6} placeholder="–" aria-label={`${name}, ${unit}`}
            onFocus={(e) => e.target.select()} onChange={(e) => onChange(e.target.value)} onKeyDown={closeOnEnter}
          />
          {unit}
        </label>
        <button type="button" aria-label={t('Më shumë')} onClick={() => step(1)}>+</button>
      </div>
      <div className="weights__choices">
        {choices.map((weight) => (
          <button key={weight} type="button" aria-pressed={weight === current} aria-label={`${formatNumber(weight)} ${unit}`} onClick={() => choose(formatNumber(weight))}>{formatNumber(weight)}</button>
        ))}
      </div>
      {optional && <button type="button" className="weights__none" aria-pressed={current === null} onClick={() => choose('')}>{t('Pa peshë')}</button>}
    </div>
  );
}
