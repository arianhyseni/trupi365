import { useEffect } from 'react';
import { lang, t, type Language } from '../i18n';
import { isLight } from '../data/activities';
import { workoutName } from '../data/plans';
import { inApp } from '../lib/app';
import type { GuideMinutes } from '../lib/guide';
import { inUnit, type Draft, type SavedWorkout } from '../lib/training';
import { readUnit, type Unit } from '../lib/units';
import { isOffline, reachable } from './offline';
import { dropUnsent, joined, keepUnsent, readUnsent, waitingFor, withUnsent, type Diary, type Unsent } from './unsent';
import { loadMemberExercises } from './memberExercises';
import { loadProgramChanges } from './programChanges';
import { forget } from './remembered';
import { supabase } from './supabase';
import { offerUndo } from './undo';
import { useMine } from './useMine';

const COLUMNS = 'id, name, performed_on, minutes, exercises, feeling, note, tiredness, recovery';

/** Supabase never sends more rows than this at once. */
const PAGE = 1000;

/** Newest first, from every year. */
export async function loadAllRows(): Promise<SavedWorkout[]> {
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

async function loadWorkouts(userId: string): Promise<SavedWorkout[]> {
  if (inApp) await sendUnsent(userId);
  const [workouts] = await Promise.all([loadAllRows(), loadProgramChanges(), loadMemberExercises()]);
  return inApp ? withUnsent(workouts, readUnsent(userId)) : workouts;
}

class NoConnection extends Error {}

/** The longest that saving waits before the phone app keeps the workout for later, in milliseconds. */
const PATIENCE = 10_000;

/** The database fills in whose row it is, so user_id is never sent. Sending the same change twice does no harm. */
async function send({ id, workout, diary, gone }: Unsent) {
  const table = supabase.from('workouts');
  const request = gone ? table.delete().eq('id', id) : workout ? table.upsert({ ...workout, ...diary }, { onConflict: 'id' }) : table.update(diary!).eq('id', id);
  const { error, status } = await (inApp ? request.abortSignal(AbortSignal.timeout(PATIENCE)) : request);
  if (error) throw status === 0 ? new NoConnection(error.message) : error;
}

/** Without internet, the phone app keeps the change and sends it later. */
async function change(next: Unsent) {
  try {
    await sendOrKeep(next);
  } finally {
    // Also when it only waits on the phone.
    forget();
  }
}

async function sendOrKeep(next: Unsent) {
  if (!inApp) return send(next);
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return send(next);
  const waiting = waitingFor(userId, next.id);
  const all = joined(waiting, next);
  try {
    if (isOffline() && !(await reachable())) throw new NoConnection();
    await send(all);
    if (waiting) dropUnsent(userId, waiting);
  } catch (e) {
    if (!(e instanceof NoConnection)) throw e;
    keepUnsent(userId, all);
  }
}

let sending: Promise<void> | null = null;

/** Sends what waits, oldest first. What the database refuses stays on the phone, so no workout gets lost without a word. */
export function sendUnsent(userId: string): Promise<void> {
  if (!readUnsent(userId).length) return Promise.resolve();
  sending ??= (async () => {
    if (!(await reachable())) return;
    for (const waiting of readUnsent(userId)) {
      try {
        await send(waiting);
        dropUnsent(userId, waiting);
      } catch (e) {
        if (e instanceof NoConnection) return;
      }
    }
  })().finally(() => { sending = null; });
  return sending;
}

export async function saveWorkout(workout: SavedWorkout) {
  await change({ id: workout.id, workout });
  // Nobody is reminded of a workout that is already done. After a walk the reminder still comes.
  if (import.meta.env.MODE === 'app' && !isLight(workout)) void import('../lib/phoneReminders').then((phone) => phone.trainedOn(workout.performed_on)).catch(() => {});
}

/** Saves only the diary of a workout that is already saved. */
export const saveDiary = (id: string, diary: Diary) => change({ id, diary });

export const deleteWorkout = (id: string) => change({ id, gone: true });

/** The parts of a watch workout that the database empties when its workout is deleted. */
const MEASURED = 'id, meters, steps, kcal, heart';

/** Deletes a workout and offers to bring it back, with what a watch measured. */
export async function deleteWithUndo(workout: SavedWorkout) {
  // Without internet nothing was deleted yet, so the measurements are still there.
  const { data: measured } = await supabase.from('watch_workouts').select(MEASURED).eq('workout_id', workout.id)
    .overrideTypes<{ id: string }[], { merge: false }>();
  await deleteWorkout(workout.id);
  offerUndo(t('U fshi'), workoutName(workout.name), async () => {
    await saveWorkout(workout);
    for (const { id, ...rest } of measured ?? []) {
      const { error } = await supabase.from('watch_workouts').update({ workout_id: workout.id, ...rest }).eq('id', id);
      if (error) throw error;
    }
  });
}

const CHANGED = 'trupi365:stervitjet';
/** Tells open pages to load the workouts again, after the watch brought new ones. */
export const workoutsChanged = () => window.dispatchEvent(new Event(CHANGED));

/** Loads all workouts of the signed-in member. */
export function useWorkouts({ remembered = false } = {}) {
  const { value: workouts, error, reload } = useMine('workouts', loadWorkouts, remembered);
  useEffect(() => {
    const again = () => { forget(); void reload(); };
    window.addEventListener(CHANGED, again);
    return () => window.removeEventListener(CHANGED, again);
  }, [reload]);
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
  /** Minutes of the warm-up and the stretches that the site leads. Workouts opened before there were any have none. */
  guide?: GuideMinutes;
  /** The warm-up is behind the member. */
  warmedUp?: 'done' | 'skipped';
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
