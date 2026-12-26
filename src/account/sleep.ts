import { useCallback, useEffect, useState } from 'react';
import type { SleepNote } from '../lib/sleep';
import { errorMessage } from './messages';
import { supabase } from './supabase';
import { useAuth } from './AuthProvider';

export interface Sleep {
  /** The member agreed that their sleep notes are kept. */
  agreed: boolean;
  /** Newest first. */
  notes: SleepNote[];
}

async function loadSleep(): Promise<Sleep> {
  const [consent, notes] = await Promise.all([
    supabase.from('sleep_consent').select('consented_at').maybeSingle(),
    supabase.from('sleep_notes').select('id, kind, started_at, ended_at, feeling, slow_start').order('ended_at', { ascending: false }).overrideTypes<SleepNote[], { merge: false }>(),
  ]);
  if (consent.error) throw consent.error;
  if (notes.error) throw notes.error;
  // The database adds seconds, which nobody types.
  const minute = (time: string) => time.slice(0, 16);
  return { agreed: consent.data !== null, notes: notes.data.map((n) => ({ ...n, started_at: minute(n.started_at), ended_at: minute(n.ended_at) })) };
}

export async function agreeToSleepNotes(userId: string) {
  const { error } = await supabase.from('sleep_consent').insert({ user_id: userId });
  if (error) throw error;
}

/** Takes back the consent. The database deletes every note with it. */
export async function deleteSleep(userId: string) {
  const { error } = await supabase.from('sleep_consent').delete().eq('user_id', userId);
  if (error) throw error;
}

// The database fills in whose row it is, so user_id is never sent.
export async function saveSleepNote(note: SleepNote) {
  const { error } = await supabase.from('sleep_notes').upsert(note, { onConflict: 'id' });
  if (error) throw error;
}

export async function deleteSleepNote(id: string) {
  const { error } = await supabase.from('sleep_notes').delete().eq('id', id);
  if (error) throw error;
}

/** Loads the sleep notes of the signed-in member. */
export function useSleep() {
  const userId = useAuth().user?.id;
  const [sleep, setSleep] = useState<Sleep | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setSleep(await loadSleep());
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    if (userId) reload();
  }, [userId, reload]);

  return { sleep, error, reload };
}
