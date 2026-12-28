import { useState } from 'react';
import { mostWeight, parseField } from '../lib/training';
import { formatNumber } from '../lib/text';
import { readUnit, toKg, toShown, useUnit } from '../lib/units';
import { lightestWeight, weightStep } from '../lib/weights';
import { Tape } from './Tape';

interface Props {
  /** The exercise, which decides the steps. */
  id: string;
  /** Kilograms, or null while there is none. */
  value: number | null;
  label: string;
  onChange: (kg: number | null) => void;
}

/** A weight in the unit of the member, to slide or type. */
export function KgTape({ id, value, label, onChange }: Props) {
  const unit = useUnit();
  const [text, setText] = useState(value === null ? '' : formatNumber(toShown(value)));
  const step = weightStep(id);
  return (
    <div className="weigh">
      <Tape
        scale={{ step, min: step, max: mostWeight[readUnit()], long: step === 1 ? 5 : 4, start: lightestWeight(id) }}
        text={text} value={parseField('weight', 'kg', text)} unit={unit} label={label} format={formatNumber} inputMode="decimal"
        onChange={(next) => { setText(next); const shown = parseField('weight', 'kg', next); onChange(shown === null ? null : toKg(shown)); }}
      />
    </div>
  );
}
