import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { formatMoment } from '../admin/format';
import { MAX_MESSAGE, type Message } from '../account/chat';
import { useSubmit } from '../account/useSubmit';
import { t } from '../i18n';
import { FormError } from './FormParts';

/** How often an open conversation looks for something new. */
const EVERY = 30_000;

interface Props {
  messages: Message[];
  /** The side of the reader, whose own messages stand on the right. */
  team?: boolean;
  /** The name above the messages of the other side. */
  other: string;
  label: string;
  /** Stands in place of the box to write in, for a member whose messages are stopped. */
  closed?: ReactNode;
  send: (id: string, message: string) => Promise<void>;
  reload: () => Promise<void>;
}

/** A conversation and the box to write in. The same one for members and in the admin panel. */
export function Chat({ messages, team = false, other, label, closed, send, reload }: Props) {
  const id = useId();
  const [text, setText] = useState('');
  // The same message keeps its id until it is sent, so trying again does not send it twice.
  const messageId = useRef(crypto.randomUUID());
  const list = useRef<HTMLOListElement>(null);
  const newest = messages.at(-1)?.id;

  useEffect(() => { list.current?.lastElementChild?.scrollIntoView({ block: 'nearest', behavior: 'instant' }); }, [newest]);
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') reload(); };
    const timer = setInterval(look, EVERY);
    document.addEventListener('visibilitychange', look);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look); };
  }, [reload]);

  const { busy, error, submit } = useSubmit(async () => {
    await send(messageId.current, text);
    messageId.current = crypto.randomUUID();
    setText('');
    await reload();
  });

  return (
    <div className="chat">
      {messages.length > 0 && (
        <ol ref={list} className="chat__list" aria-live="polite">
          {messages.map((m) => {
            const mine = m.from_team === team;
            return (
              <li key={m.id} className={mine ? 'is-mine' : undefined}>
                <p>{m.body}</p>
                <small>{mine ? t('Ti') : other}, {formatMoment(m.created_at)}{mine && m.read_at && `, ${t('e lexuar')}`}</small>
              </li>
            );
          })}
        </ol>
      )}
      {closed ?? <form className="chat__form" onSubmit={submit}>
        <div className="field">
          <label htmlFor={id}>{label}</label>
          <textarea id={id} rows={3} required maxLength={MAX_MESSAGE} value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <FormError message={error} />
        <button className="button button--accent" disabled={busy || !text.trim()}>{busy ? t('Po dërgohet…') : t('Dërgo')}</button>
      </form>}
    </div>
  );
}
