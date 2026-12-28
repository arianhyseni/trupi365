import { t } from '../i18n';

interface Props<T extends string | number> {
  label: string;
  /** Hides the label on screen but keeps it for screen readers. */
  hideLabel?: boolean;
  options: readonly { value: T; label: string }[];
  /** Null while nothing is selected yet. */
  value: T | null;
  onChange: (value: T) => void;
}

/** A row of buttons where one can be selected. */
export function Choice<T extends string | number>({ label, hideLabel, options, value, onChange }: Props<T>) {
  return (
    <div className="choice" role="group" aria-label={label}>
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
  { value: 'f', label: t('Grua') },
  { value: 'm', label: t('Burrë') },
] as const;

/** How the weights of exercises are shown. */
export const unitOptions = [{ value: 'kg', label: t('Kilogramë') }, { value: 'lb', label: t('Paund (lb)') }] as const;
