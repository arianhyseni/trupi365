import { useCallback, useEffect, useState } from 'react';
import { lang, type Language } from '../i18n';
import { inUnit, type Draft, type SavedWorkout } from '../lib/training';
import { readUnit, type Unit } from '../lib/units';
import { useAuth } from './AuthProvider';
import { errorMessage } from './messages';
import { loadMemberExercises } from './memberExercises';
import { loadProgramChanges } from './programChanges';
import { supabase } from './supabase';

const COLUMNS = 'id, name, performed_on, minutes, exercises, feeling, note, tiredness, recovery';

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
  const [workouts] = await Promise.all([loadAllRows(), loadProgramChanges(), loadMemberExercises()]);
  return workouts;
}

// The database fills in whose row it is, so user_id is never sent.
export async function saveWorkout(workout: SavedWorkout) {
  const { error } = await supabase.from('workouts').upsert(workout, { onConflict: 'id' });
  if (error) throw error;
}

export type Diary = Required<Pick<SavedWorkout, 'note' | 'tiredness' | 'recovery'>>;
/** Saves only the diary of a workout that is already saved. */
export async function saveDiary(id: string, diary: Diary) {
  const { error } = await supabase.from('workouts').update(diary).eq('id', id);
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
  /** The unit of the typed weights. Before there was a choice, it was always kilograms. */
  unit?: Unit;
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

/** The same workout with its weights in another unit. */
export const withUnit = (open: OpenWorkout, unit: Unit): OpenWorkout => ({ ...open, unit, draft: inUnit(open.draft, open.unit ?? 'kg', unit) });

export function readOpenWorkout(userId: string): OpenWorkout | null {
  try {
    const kept: OpenWorkout | null = JSON.parse(localStorage.getItem(key(userId)) ?? 'null');
    const open = kept && withUnit(kept, readUnit());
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
