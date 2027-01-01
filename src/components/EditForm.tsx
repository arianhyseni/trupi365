import { useState, type FormEvent, type ReactNode } from 'react';
import { useSubmit } from '../account/useSubmit';
import { FormError } from './FormParts';
import { toast } from '../lib/toast';
import { t } from '../i18n';

interface Props {
  /** Says what is missing or wrong, before anything is saved. An empty text means that there is more to answer. */
  check: () => string | null;
  save: () => Promise<void>;
  reload: () => Promise<void>;
  close: () => void;
  className?: string;
  children: ReactNode;
}

/** Changes some saved answers, in a sheet. */
export function EditForm({ check, save, reload, close, className = 'form', children }: Props) {
  const [problem, setProblem] = useState<string | null>(null);
  const { busy, error, submit } = useSubmit(async () => {
    await save();
    await reload();
    close();
    toast({ look: 'saved', title: t('U ruajt') });
  });
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const found = check();
    setProblem(found);
    if (found === null) submit();
  };
  return (
    <form className={className} onSubmit={onSubmit}>
      {children}
      <FormError message={problem ?? error} />
      <div className="form__buttons">
        <button type="button" className="button button--quiet" onClick={close}>{t('Anulo')}</button>
        <button className="button button--accent" disabled={busy}>{busy ? t('Po ruhet…') : t('Ruaj')}</button>
      </div>
    </form>
  );
}
