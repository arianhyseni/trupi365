import type { WeightNote } from '../lib/goal';
import { supabase } from './supabase';
import { useMine } from './useMine';

// The database fills in whose row it is, and puts the newest weight in the profile.
export async function saveWeightNote(note: WeightNote) {
  const { error } = await supabase.from('weight_notes').upsert(note, { onConflict: 'user_id,noted_on' });
  if (error) throw error;
}

export async function deleteWeightNote({ noted_on }: WeightNote) {
  const { error } = await supabase.from('weight_notes').delete().eq('noted_on', noted_on);
  if (error) throw error;
}

async function loadWeights(): Promise<WeightNote[]> {
  const { data, error } = await supabase.from('weight_notes').select('noted_on, kg').order('noted_on').overrideTypes<WeightNote[], { merge: false }>();
  if (error) throw error;
  return data;
}

/** Loads the weight notes of the signed-in member, oldest first. */
export function useWeights({ remembered = false } = {}) {
  const { value: notes, error, reload } = useMine('weights', loadWeights, remembered);
  return { notes, error, reload };
}
