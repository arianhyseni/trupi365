import { useEffect, useId, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { calendarWeekdays, weekdays } from '../data/plans';
import {
  addDays, addMonths, addSlashes, formatDate, monthNames, parseDate, partsOf, todayIso, toIso, weekdayOf,
} from '../lib/date';
import { t } from '../i18n';

interface Props {
  label: string;
  /** yyyy-mm-dd, or null while there is no date. */
  value: string | null;
  /** The first day that can be chosen, yyyy-mm-dd. */
  min: string;
  /** The last day that can be chosen, yyyy-mm-dd. */
  max?: string;
  /** The form can't be sent without a date. */
  required?: boolean;
  onChange: (value: string | null) => void;
}

const problemWith = (text: string, min: string, max?: string) => {
  if (!text) return '';
  const date = parseDate(text);
  if (!date) return t('Shkruaje datën si dd/mm/yyyy, për shembull 05/03/2027.');
  if (max && date > max) return t('Zgjidh një datë deri më {max}.', { max: formatDate(max) });
  return date < min ? t('Zgjidh një datë nga {min} e tutje.', { min: formatDate(min) }) : '';
};

/** A date that can be typed as dd/mm/yyyy or picked from a calendar. */
export function DateField({ label, value, min, max, required, onChange }: Props) {
  const id = useId();
  const [text, setText] = useState(value ? formatDate(value) : '');
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const problem = problemWith(text, min, max);

  // The browser then stops the form and shows this message at the field.
  useEffect(() => { inputRef.current?.setCustomValidity(problem); }, [problem]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  const update = (next: string) => {
    setText(next);
    onChange(problemWith(next, min, max) ? null : parseDate(next));
  };

  const type = ({ target }: ChangeEvent<HTMLInputElement>) => {
    // Corrections in the middle or with backspace stay as typed, so the cursor does not jump.
    const addsAtEnd = target.value.length > text.length && target.selectionStart === target.value.length;
    update(addsAtEnd ? addSlashes(target.value) : target.value);
  };

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const pick = (date: string | null) => {
    update(date ? formatDate(date) : '');
    close();
  };

  return (
    <div
      className="field date-field"
      ref={rootRef}
      onKeyDown={(e) => { if (open && e.key === 'Escape') close(); }}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    >
      <label htmlFor={id}>{label}</label>
      <div className="date-field__box">
        <input
          id={id} ref={inputRef} value={text} placeholder="dd/mm/yyyy" inputMode="numeric" autoComplete="off" maxLength={10} required={required}
          onChange={type} onBlur={() => { const date = parseDate(text); if (date) setText(formatDate(date)); }}
        />
        <button ref={buttonRef} type="button" aria-label={t('Hap kalendarin')} aria-expanded={open} onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 3v4M16.5 3v4M3.5 10h17M6.5 5h11a3 3 0 0 1 3 3v9.5a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" /></svg>
        </button>
      </div>
      {open && <Calendar value={problem ? null : value} min={min} max={max} clearable={!required} onPick={pick} />}
    </div>
  );
}

function Calendar({ value, min, max, clearable, onPick }: { value: string | null; min: string; max?: string; clearable: boolean; onPick: (date: string | null) => void }) {
  const today = todayIso();
  // The day the arrow keys are on. Its month is the one shown.
  const [active, setActive] = useState(value ?? max ?? min);
  const calendarRef = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(true);
  const { year, month } = partsOf(active);
  const first = toIso(year, month, 1);
  const days = Array.from({ length: partsOf(toIso(year, month + 1, 0)).day }, (_, i) => addDays(first, i));

  useEffect(() => { calendarRef.current?.scrollIntoView({ block: 'nearest' }); }, []);
  useEffect(() => {
    if (moveFocus.current) calendarRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
    moveFocus.current = false;
  }, [active]);

  const goTo = (date: string, focusDay: boolean) => {
    const next = date < min ? min : max && date > max ? max : date;
    if (next === active) return;
    moveFocus.current = focusDay;
    setActive(next);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const target = {
      ArrowLeft: () => addDays(active, -1),
      ArrowRight: () => addDays(active, 1),
      ArrowUp: () => addDays(active, -7),
      ArrowDown: () => addDays(active, 7),
      Home: () => addDays(active, -weekdayOf(active)),
      End: () => addDays(active, 6 - weekdayOf(active)),
      PageUp: () => addMonths(active, -1),
      PageDown: () => addMonths(active, 1),
    }[event.key];
    if (!target) return;
    event.preventDefault();
    goTo(target(), true);
  };

  return (
    <div className="calendar" ref={calendarRef} role="dialog" aria-label={t('Zgjidh datën')}>
      <div className="calendar__top">
        <button type="button" aria-label={t('Muaji i kaluar')} disabled={first <= min} onClick={() => goTo(addMonths(active, -1), false)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6" /></svg>
        </button>
        <b aria-live="polite">{monthNames[month]} {year}</b>
        <button type="button" aria-label={t('Muaji tjetër')} disabled={max !== undefined && addDays(first, days.length - 1) >= max} onClick={() => goTo(addMonths(active, 1), false)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" /></svg>
        </button>
      </div>
      <div className="calendar__names" aria-hidden="true">{calendarWeekdays.map((name) => <span key={name}>{name}</span>)}</div>
      <div className="calendar__days" onKeyDown={onKeyDown}>
        {days.map((date, i) => (
          <button
            key={date} type="button" disabled={date < min || (max !== undefined && date > max)} tabIndex={date === active ? 0 : -1}
            style={i === 0 ? { gridColumnStart: weekdayOf(date) + 1 } : undefined}
            aria-label={`${weekdays[weekdayOf(date)]}, ${formatDate(date)}`}
            aria-pressed={date === value} aria-current={date === today ? 'date' : undefined}
            onClick={() => onPick(date)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      {value && clearable && <button type="button" className="calendar__clear" onClick={() => onPick(null)}>{t('Hiqe datën')}</button>}
    </div>
  );
}
