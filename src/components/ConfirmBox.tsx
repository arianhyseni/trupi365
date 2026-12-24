import type { ReactNode } from 'react';

interface Props {
  label: string;
  /** The question, and what happens. */
  children: ReactNode;
  no: string;
  yes: string;
  danger?: boolean;
  busy?: boolean;
  onNo: () => void;
  onYes: () => void;
}

/** Asks once more before something that matters. */
export function ConfirmBox({ label, children, no, yes, danger, busy, onNo, onYes }: Props) {
  return (
    <div className="confirm" role="group" aria-label={label}>
      <p>{children}</p>
      <div className="form__buttons">
        <button type="button" className="button button--quiet" autoFocus onClick={onNo}>{no}</button>
        <button type="button" className={`button ${danger ? 'button--danger' : 'button--accent'}`} disabled={busy} onClick={onYes}>{yes}</button>
      </div>
    </div>
  );
}
