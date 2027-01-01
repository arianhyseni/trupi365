import { useEffect } from 'react';
import { messagesSeen, type NewMessages } from '../account/chat';
import chat from '../assets/objects/chat-small.webp';
import { isFocused } from '../data/pages';
import { t } from '../i18n';
import { toast } from './toast';

/** How often an open page looks for new messages, in milliseconds. */
const EVERY = 120_000;
const KEY = 'trupi365:ping';

type Counts = Pick<NewMessages, 'answers' | 'members'>;

/** What this tab already said, so going from page to page or loading it again says nothing twice. */
function readSaid(): Counts {
  try {
    return { answers: 0, members: 0, ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { answers: 0, members: 0 };
  }
}

/** An alert for each new message, but never in the middle of a workout and not on the page of the messages. */
export function usePing({ answers, members, known }: NewMessages, pathname: string) {
  useEffect(() => {
    if (!known || isFocused(pathname)) return;
    const said = readSaid();
    if (answers > said.answers && pathname !== '/mesazhet') toast({ look: 'ping', image: chat, title: 'Trupi365', text: t('Ke një përgjigje të re'), to: '/mesazhet' });
    if (members > said.members && !pathname.startsWith('/admin/mesazhet')) toast({ look: 'ping', image: chat, title: t('Mesazh i ri'), text: t('Një anëtar të ka shkruar'), to: '/admin/mesazhet' });
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ answers, members }));
    } catch {
      // Without storage, a page that loads again says it once more.
    }
  }, [answers, members, known, pathname]);

  useEffect(() => {
    if (!known) return;
    const look = () => { if (!document.hidden && navigator.onLine) messagesSeen(); };
    const timer = setInterval(look, EVERY);
    return () => clearInterval(timer);
  }, [known]);
}
