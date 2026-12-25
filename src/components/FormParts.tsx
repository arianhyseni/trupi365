import { useId, type ComponentProps, type InputHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Rich } from './Rich';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}

export function Field({ label, hint, ...input }: FieldProps) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}

export function Checkbox({ children, ...input }: ComponentProps<'input'> & { children: ReactNode }) {
  return (
    <label className="checkbox">
      <input type="checkbox" {...input} />
      <span>{children}</span>
    </label>
  );
}

/** Everyone agrees to this once, on the sign-up form or after signing up with Google. */
export function AgreeToTerms(input: InputHTMLAttributes<HTMLInputElement>) {
  return <Checkbox required {...input}><Rich text="Jam 18 vjeç ose më shumë dhe pranoj <a>kushtet</a>. Kam lexuar <a2>si ruhen të dhënat e mia</a2>." tags={{ a: <Link to="/kushtet" target="_blank" />, a2: <Link to="/privatesia" target="_blank" /> }} /></Checkbox>;
}

interface MultiChoiceProps<T extends string> {
  label: string;
  hint?: string;
  options: readonly { value: T; label: string }[];
  values: T[];
  onChange: (values: T[]) => void;
}

/** A row of buttons where any number can be selected. */
export function MultiChoice<T extends string>({ label, hint, options, values, onChange }: MultiChoiceProps<T>) {
  const toggle = (value: T) => onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);
  return (
    <div className="choice" role="group" aria-label={hint ? `${label} ${hint}` : label}>
      <div className="choice__label" aria-hidden="true">{label}{hint && <small>{hint}</small>}</div>
      <div className="choice__options">
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={values.includes(o.value)} onClick={() => toggle(o.value)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  return <div role="alert">{message && <p className="form-error">{message}</p>}</div>;
}

/** The narrow page that holds a single form. */
export function FormPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="section gutter">
      <title>{`${title}, Trupi365`}</title>
      <div className="form-page">
        <h1 className="title">{title}</h1>
        {children}
      </div>
    </section>
  );
}
