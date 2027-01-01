import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { useAuth } from './AuthProvider';
import { supabase } from './supabase';

export interface Message {
  id: string;
  /** An answer from Trupi365. Members never see which admin wrote it. */
  from_team: boolean;
  body: string;
  created_at: string;
  /** When the other side opened it. */
  read_at: string | null;
}

/** The same limit as the database has. */
export const MAX_MESSAGE = 2000;

const SEEN = 'trupi365:messages-seen';
/** Tells the menu to count again. */
export const messagesSeen = () => window.dispatchEvent(new Event(SEEN));

/** The member's conversation, oldest first, and whether an admin stopped their messages. The answers count as read from now on. */
export async function openMyChat(): Promise<{ messages: Message[]; stopped: boolean }> {
  const [{ data, error }, stop] = await Promise.all([
    supabase.from('messages').select('id, from_team, body, created_at, read_at')
      .order('created_at').order('id').overrideTypes<Message[], { merge: false }>(),
    // When this fails, the box to write in stays, and the database still refuses.
    supabase.from('message_stops').select('user_id').maybeSingle(),
  ]);
  if (error) throw error;
  if (data.some((m) => m.from_team && !m.read_at)) {
    // When it fails, the dot in the menu stays and the next visit tries again.
    const { error } = await supabase.rpc('read_answers');
    if (!error) messagesSeen();
  }
  return { messages: data, stopped: Boolean(stop.data) };
}

/** Emails the other side that a message waits. The message is saved already, so nobody waits for this and a failure changes nothing. */
export const emailAbout = (id: string) => { supabase.functions.invoke('message-email', { body: { message: id } }).catch(() => {}); };

export async function sendMessage(id: string, message: string) {
  const { error } = await supabase.rpc('send_message', { message_id: id, message });
  if (error) throw error;
  emailAbout(id);
}

export async function deleteMyChat(userId: string) {
  const { error } = await supabase.from('messages').delete().eq('user_id', userId);
  if (error) throw error;
}

export interface NewMessages {
  /** Answers that the member has not opened. */
  answers: number;
  /** For admins, how many members wrote something nobody has opened. */
  members: number;
  /** The database has answered. */
  known: boolean;
}

const none: NewMessages = { answers: 0, members: 0, known: false };

/** Counted again on every page. Without an answer from the database there is simply no dot. */
export function useNewMessages(): NewMessages {
  const userId = useAuth().user?.id;
  const { pathname } = useLocation();
  const [found, setFound] = useState(none);
  useEffect(() => {
    if (!userId) return setFound(none);
    let current = true;
    const count = () => supabase.rpc('new_messages').then(({ data }) => { if (current) setFound(data ? { ...(data as NewMessages), known: true } : none); });
    count();
    window.addEventListener(SEEN, count);
    return () => { current = false; window.removeEventListener(SEEN, count); };
  }, [userId, pathname]);
  return found;
}
