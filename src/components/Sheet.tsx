import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { t } from '../i18n';
import type { Room } from '../lib/useRoom';

interface Props {
  title: string;
  subtitle?: ReactNode;
  /** A form stays open on a click beside it, so nothing that was typed gets lost. */
  keepOpen?: boolean;
  className?: string;
  /** The topic, which gives the window its own background. */
  room?: Room;
  onClose: () => void;
  children: ReactNode;
}

/** A window over the page: from the bottom on a phone, in the middle on a computer. */
export function Sheet({ title, subtitle, keepOpen, className = '', room, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Open before the content's own effects run, so they can measure and scroll.
  useLayoutEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  return (
    // A click on the dialog itself, not on something in it, is a click beside the sheet.
    <dialog ref={dialog} className={`sheet ${className}`.trim()} data-room={room} aria-labelledby={titleId} onClose={onClose} onClick={(event) => { if (!keepOpen && event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="sheet__top">
        <div>
          <h2 id={titleId}>{title}</h2>
          {subtitle}
        </div>
        <button type="button" className="button button--quiet" onClick={() => dialog.current?.close()}>{t('Mbyll')}</button>
      </div>
      <div className="sheet__body">{children}</div>
    </dialog>
  );
}
