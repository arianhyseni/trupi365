import { useEffect, useId, useRef, type ComponentProps, type InputHTMLAttributes, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { objectOf } from '../data/pageObjects';
import { pageOf, type PageLink } from '../data/pages';
import { toast } from '../lib/toast';
import { t } from '../i18n';
import { Icon, type IconName } from './Icon';
import { Poster } from './Poster';
import { Rich } from './Rich';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  /** A small picture at the start of the field. */
  icon?: IconName;
}

export function Field({ label, hint, icon, ...input }: FieldProps) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {icon && <Icon name={icon} />}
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

/** What went wrong, beside the button. When that place is out of sight, an alert says it too. */
export function FormError({ message }: { message: string | null }) {
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const own = place.current;
    if (!message || !own?.offsetParent) return;
    const { top, bottom } = own.getBoundingClientRect();
    if (bottom > 0 && top < innerHeight) return;
    toast({ look: 'error', title: message, silent: true, action: { label: t('Shihe'), run: () => own.scrollIntoView({ block: 'center' }) } });
  }, [message]);
  return <div role="alert" ref={place}>{message && <p className="form-error">{message}</p>}</div>;
}

/** The narrow page that holds a single form. */
export function FormPage({ title, head, back, children }: { title: string; back?: PageLink; /** For the pages that search engines may show. */ head?: ReactNode; children: ReactNode }) {
  return (
    <>
      {head ?? <title>{`${title}, Trupi365`}</title>}
      <Poster title={title} image={objectOf(pageOf(useLocation().pathname))} size={[220, 340]} back={back} />
      <section className="section gutter">
        <div className="form-page">{children}</div>
      </section>
    </>
  );
}
