import { applyChanges, type SavedChange } from '../lib/programChanges';
import { supabase } from './supabase';

let loading: Promise<void> | null = null;

async function load() {
  const { data, error } = await supabase.rpc('program_changes');
  if (error) throw error;
  applyChanges(data as SavedChange[]);
}

/** Puts the approved changes into the program rules, once per visit. Everything that builds a program waits for it. */
export function loadProgramChanges(): Promise<void> {
  loading ??= load().catch((e) => { loading = null; throw e; });
  return loading;
}

/** Reads them again, after a decision in the admin panel. */
export function reloadProgramChanges(): Promise<void> {
  loading = null;
  return loadProgramChanges();
}
