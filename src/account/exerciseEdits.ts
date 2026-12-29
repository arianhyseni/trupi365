import { useEffect, useState } from 'react';
import { supabase } from './supabase';

/** What the trainer changed in the admin panel. Null keeps the text that is in the code. */
export interface ExerciseEdit {
  exercise_id: string;
  english: string | null;
  /** One step per line. */
  steps: string | null;
  english_steps: string | null;
  hidden: boolean;
  approved: boolean;
}

export type ExerciseEdits = ReadonlyMap<string, ExerciseEdit>;

const none: ExerciseEdits = new Map();
let latest = none;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

/** The changes that have loaded so far. */
export const latestEdits = (): ExerciseEdits => latest;

export async function loadExerciseEdits() {
  const { data, error } = await supabase
    .from('exercise_edits').select('exercise_id, english, steps, english_steps, hidden, approved')
    .overrideTypes<ExerciseEdit[], { merge: false }>();
  if (error) throw error;
  latest = new Map(data.map((edit) => [edit.exercise_id, edit]));
  listeners.forEach((listener) => listener());
}

/** The changes, loaded once per visit. Until they arrive, and without a connection, the site shows its own texts. */
export function useExerciseEdits(): ExerciseEdits {
  const [edits, setEdits] = useState(latest);
  useEffect(() => {
    const update = () => setEdits(latest);
    listeners.add(update);
    update();
    loading ??= loadExerciseEdits().catch(() => { loading = null; });
    return () => { listeners.delete(update); };
  }, []);
  return edits;
}
