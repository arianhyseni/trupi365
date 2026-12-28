import { useEffect } from 'react';
import { t } from '../i18n';

type Input = HTMLInputElement | HTMLTextAreaElement;

/** What is wrong with a field, in the language of the site instead of the language of the browser. */
export function messageFor({ validity, type, minLength }: Pick<Input, 'type' | 'minLength'> & { validity: Partial<ValidityState> }): string {
  if (validity.valueMissing) return type === 'checkbox' ? t('Shëno këtë kuti për të vazhduar.') : t('Plotësoje këtë fushë.');
  if (type === 'email') return t('Shkruaje emailin e plotë, për shembull emri@gmail.com.');
  if (type === 'url') return t('Adresa fillon me https://');
  if (validity.tooShort) return t('Të paktën {min} shenja.', { min: minLength });
  return t('Kontrolloje këtë fushë.');
}

/** The messages that a browser shows by itself when a field is empty or wrong. */
export function useBrowserMessages() {
  useEffect(() => {
    const ours = new WeakSet<Element>();
    const isField = (target: EventTarget | null): target is Input => target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
    const onInvalid = ({ target }: Event) => {
      // A field with a message of its own, such as a date, keeps it.
      if (!isField(target) || target.validity.customError) return;
      ours.add(target);
      target.setCustomValidity(messageFor(target));
    };
    // A field with a message counts as wrong, so the message goes before the field is checked again.
    const clear = ({ target }: Event) => {
      const form = target instanceof Element ? target.closest('form') : null;
      const fields = isField(target) ? [target] : [...(form?.querySelectorAll<Input>('input, textarea') ?? [])];
      fields.forEach((field) => { if (ours.delete(field)) field.setCustomValidity(''); });
    };
    const events = ['input', 'change', 'click'] as const;
    document.addEventListener('invalid', onInvalid, true);
    events.forEach((name) => document.addEventListener(name, clear, true));
    return () => {
      document.removeEventListener('invalid', onInvalid, true);
      events.forEach((name) => document.removeEventListener(name, clear, true));
    };
  }, []);
}
