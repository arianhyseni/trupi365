interface Props<T extends string | number> {
  label: string;
  /** Hides the label on screen but keeps it for screen readers. */
  hideLabel?: boolean;
  options: readonly { value: T; label: string }[];
  /** Null while nothing is selected yet. */
  value: T | null;
  onChange: (value: T) => void;
  onDark?: boolean;
}

/** A row of buttons where one can be selected. */
export function Choice<T extends string | number>({ label, hideLabel, options, value, onChange, onDark }: Props<T>) {
  return (
    <div className={onDark ? 'choice choice--dark' : 'choice'} role="group" aria-label={label}>
      {!hideLabel && <div className="choice__label" aria-hidden="true">{label}</div>}
      <div className="choice__options">
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export const sexOptions = [
  { value: 'f', label: 'Grua' },
  { value: 'm', label: 'Burrë' },
] as const;
