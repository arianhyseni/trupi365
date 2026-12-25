import type { ReactNode, Ref } from 'react';

/** One closed line with a short summary. A tap opens the rest. */
export function Fold({ title, note, open, ref, children }: { title: string; note?: string; open?: boolean; ref?: Ref<HTMLDetailsElement>; children: ReactNode }) {
  return (
    <details className="fold" ref={ref} open={open}>
      <summary>
        <span>
          <h2>{title}</h2>
          {note && <small>{note}</small>}
        </span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9.5 6 6 6-6" /></svg>
      </summary>
      <div className="fold__body">{children}</div>
    </details>
  );
}
