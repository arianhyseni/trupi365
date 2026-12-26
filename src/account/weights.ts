import { useCallback, useEffect, useState } from 'react';
import type { WeightNote } from '../lib/goal';
import { useAuth } from './AuthProvider';
import { errorMessage } from './messages';
import { supabase } from './supabase';

// The database fills in whose row it is, and puts the newest weight in the profile.
export async function saveWeightNote(note: WeightNote) {
  const { error } = await supabase.from('weight_notes').upsert(note, { onConflict: 'user_id,noted_on' });
  if (error) throw error;
}

export async function deleteWeightNote({ noted_on }: WeightNote) {
  const { error } = await supabase.from('weight_notes').delete().eq('noted_on', noted_on);
  if (error) throw error;
}

/** Loads the weight notes of the signed-in member, oldest first. */
export function useWeights() {
  const userId = useAuth().user?.id;
  const [notes, setNotes] = useState<WeightNote[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const { data, error } = await supabase.from('weight_notes').select('noted_on, kg').order('noted_on').overrideTypes<WeightNote[], { merge: false }>();
      if (error) throw error;
      setNotes(data);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    if (userId) reload();
  }, [userId, reload]);

  return { notes, error, reload };
}
