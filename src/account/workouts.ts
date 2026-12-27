import { useCallback, useEffect, useState } from 'react';
import { lang, type Language } from '../i18n';
import type { Draft, SavedWorkout } from '../lib/training';
import { useAuth } from './AuthProvider';
import { errorMessage } from './messages';
import { loadProgramChanges } from './programChanges';
import { supabase } from './supabase';

const COLUMNS = 'id, name, performed_on, minutes, exercises, feeling';

/** Supabase never sends more rows than this at once. */
const PAGE = 1000;

/** Newest first, from every year. */
async function loadAllRows(): Promise<SavedWorkout[]> {
  const all: SavedWorkout[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from('workouts').select(COLUMNS)
      .order('performed_on', { ascending: false }).order('created_at', { ascending: false }).order('id')
      .range(all.length, all.length + PAGE - 1)
      .overrideTypes<SavedWorkout[], { merge: false }>();
    if (error) throw error;
    all.push(...data);
    if (data.length < PAGE) return all;
  }
}

async function loadWorkouts(): Promise<SavedWorkout[]> {
  const [workouts] = await Promise.all([loadAllRows(), loadProgramChanges()]);
  return workouts;
}

// The database fills in whose row it is, so user_id is never sent.
export async function saveWorkout(workout: SavedWorkout) {
  const { error } = await supabase.from('workouts').upsert(workout, { onConflict: 'id' });
  if (error) throw error;
}

export async function deleteWorkout(id: string) {
  const { error } = await supabase.from('workouts').delete().eq('id', id);
  if (error) throw error;
}

/** Loads all workouts of the signed-in member. */
export function useWorkouts() {
  const userId = useAuth().user?.id;
  const [workouts, setWorkouts] = useState<SavedWorkout[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setWorkouts(await loadWorkouts());
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    if (userId) reload();
  }, [userId, reload]);

  return { workouts, error };
}

/** The workout in progress. It stays on this device until it is finished, so a lost connection in the gym costs nothing. */
export interface OpenWorkout {
  draft: Draft;
  /** The language of the intro. */
  lang?: Language;
  /** What the week says about the workout, such as the warm-up. */
  intro: string[];
  startedAt: number;
  /** The exercise on screen. */
  current: number;
  rest: { endsAt: number; seconds: number } | null;
  /** The time for as many rounds as possible, once it runs. */
  clock?: { endsAt: number; seconds: number } | 'over';
}

const key = (userId: string) => `trupi365:stervitja:${userId}`;

export function readOpenWorkout(userId: string): OpenWorkout | null {
  try {
    const open: OpenWorkout | null = JSON.parse(localStorage.getItem(key(userId)) ?? 'null');
    // Exercises get their name from the id, but the intro is only text. Workouts from before the English site are Albanian.
    return open && (open.lang ?? 'sq') !== lang ? { ...open, lang, intro: [] } : open;
  } catch {
    return null;
  }
}

/** Pass null when the workout is finished or thrown away. */
export function keepOpenWorkout(userId: string, workout: OpenWorkout | null) {
  try {
    if (workout) localStorage.setItem(key(userId), JSON.stringify(workout));
    else localStorage.removeItem(key(userId));
  } catch {
    // Without storage the workout still works, as long as the page stays open.
  }
}
