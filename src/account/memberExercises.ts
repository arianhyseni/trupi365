import { setMemberExercises, type MemberExercise } from '../data/memberExercises';
import { supabase } from './supabase';

let loading: Promise<void> | null = null;

async function load() {
  const { data, error } = await supabase
    .from('own_exercises').select('id, name, kind, tool, per_side, main, helping, hidden')
    .overrideTypes<MemberExercise[], { merge: false }>();
  if (error) throw error;
  setMemberExercises(data);
}

/** Reads the member's exercises. A page that asks twice at the same time waits for one answer. */
export function loadMemberExercises(): Promise<void> {
  loading ??= load().finally(() => { loading = null; });
  return loading;
}

// The database fills in whose row it is, so user_id is never sent.
export async function saveMemberExercise(exercise: MemberExercise) {
  const { error } = await supabase.from('own_exercises').upsert(exercise, { onConflict: 'user_id,id' });
  if (error) throw error;
  await load();
}
