import { Fragment, createContext, use, useState, type ReactNode } from 'react';
import { t } from '../i18n';
import { FormError, FormPage } from './FormParts';

const Again = createContext(() => location.reload());

/** Lets a page start over without opening the site again, which would fail without internet. */
export function MayStartOver({ children }: { children: ReactNode }) {
  const [times, setTimes] = useState(0);
  return <Again value={() => setTimes((n) => n + 1)}><Fragment key={times}>{children}</Fragment></Again>;
}

/** In place of a page whose data did not load. */
export function LoadProblem({ title, message }: { title: string; message: string | null }) {
  const again = use(Again);
  return (
    <FormPage title={title}>
      <FormError message={message} />
      <p><button type="button" className="button button--accent" onClick={again}>{t('Provo përsëri')}</button></p>
    </FormPage>
  );
}
