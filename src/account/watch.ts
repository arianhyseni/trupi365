import { useCallback, useEffect, useState } from 'react';
import { activityOf } from '../data/activities';
import { workoutName, nameToSave } from '../data/plans';
import { DAYS_BACK, activityFor, dayOf, hasMore, minutesOf, newSessions, sessionOf, together, writtenDown, writtenLater, type Measured, type WatchSession, type WatchWorkout } from '../lib/watch';
import type { SavedWorkout } from '../lib/training';
import { useAuth } from './AuthProvider';
import { errorMessage } from './messages';
import { reachable } from './offline';
import { supabase } from './supabase';
import { loadAllRows, workoutsChanged } from './workouts';

const COLUMNS = 'id, workout_id, started_at, ended_at, source, meters, steps, kcal, heart';
const DAY = 86_400_000;
/** A watch may send the rest of a workout this much later. */
const STILL_COMING = 2 * DAY;
/** The app looks again this long after the last time, when it opens. */
const PAUSE = 5 * 60_000;

/** What this phone knows about the connection. Each phone is connected on its own. */
interface Connection {
  since: number;
  /** When it last looked. */
  checked?: number;
}

const key = (userId: string) => `trupi365:ora:${userId}`;
export function readConnection(userId: string): Connection | null {
  try {
    return JSON.parse(localStorage.getItem(key(userId)) ?? 'null');
  } catch {
    return null;
  }
}
export function keepConnection(userId: string, connection: Connection | null) {
  if (connection) localStorage.setItem(key(userId), JSON.stringify(connection));
  else localStorage.removeItem(key(userId));
}

async function hasAgreed(): Promise<boolean> {
  const { data, error } = await supabase.from('watch_consent').select('consented_at').maybeSingle();
  if (error) throw error;
  return data !== null;
}

export async function agreeToWatch(userId: string) {
  if (await hasAgreed()) return;
  const { error } = await supabase.from('watch_consent').insert({ user_id: userId });
  if (error) throw error;
}

/** Takes back the consent. The database deletes what the watch measured, and the workouts stay in the calendar. */
export async function deleteWatchData(userId: string) {
  const { error } = await supabase.from('watch_consent').delete().eq('user_id', userId);
  if (error) throw error;
}

/** Whether the member agreed. Null while it loads. */
export function useWatchConsent() {
  const [agreed, setAgreed] = useState<boolean | null>(null);
  const reload = useCallback(() => hasAgreed().then(setAgreed, () => {}), []);
  useEffect(() => { void reload(); }, [reload]);
  return { agreed, reload };
}

/** What the watch measured during a workout. Null when it measured nothing, undefined while it loads. */
export function useWatchWorkout(workoutId: string) {
  const userId = useAuth().user?.id;
  const [watch, setWatch] = useState<WatchWorkout | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!userId) return;
    let gone = false;
    supabase.from('watch_workouts').select(COLUMNS).eq('workout_id', workoutId).order('started_at').limit(1).overrideTypes<WatchWorkout[], { merge: false }>()
      .then(({ data, error }) => { if (!gone) { setWatch(data?.[0] ?? null); setError(error && errorMessage(error)); } });
    return () => { gone = true; };
  }, [userId, workoutId]);
  return { watch, error };
}

/** The same id for the same recording and member, so a second try never adds it twice. */
export async function idOf(userId: string, { source, start }: Pick<WatchSession, 'source' | 'start'>): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${userId}:${source}:${start}`))).slice(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

/** The part of the phone, so tests can take its place. */
export interface Phone {
  readSessions(from: number, to: number): Promise<WatchSession[]>;
  measure(session: WatchSession): Promise<Measured>;
}

function workoutFor(id: string, session: WatchSession, { meters }: Measured): SavedWorkout {
  const activity = activityOf(activityFor(session.type))!;
  const name = workoutName(activity.name);
  const minutes = minutesOf(session);
  const set = { seconds: minutes * 60, ...(activity.distance && meters && { meters }) };
  return { id, name: nameToSave(name), performed_on: dayOf(session), minutes, exercises: [{ id: activity.id, name, kind: 'clock', perSide: false, sets: [set], from: 'watch' }] };
}

/** Brings what is new on the phone into the calendar. Returns how many workouts came. */
export async function bringIn(phone: Phone, userId: string, since: number, now: number): Promise<number> {
  const from = since - DAYS_BACK * DAY;
  const sessions = await phone.readSessions(from, now);
  const [rows, all] = await Promise.all([
    supabase.from('watch_workouts').select(COLUMNS).gte('ended_at', new Date(from).toISOString()).order('started_at').overrideTypes<WatchWorkout[], { merge: false }>(),
    loadAllRows(),
  ]);
  if (rows.error) throw rows.error;
  const known = rows.data;
  const linked = new Set(known.flatMap((row) => row.workout_id ?? []));
  let [added, changed] = [0, false];

  for (const session of newSessions(sessions, known)) {
    const id = await idOf(userId, session);
    const measured = await phone.measure(session);
    const written = writtenDown({ kind: activityFor(session.type), day: dayOf(session), minutes: minutesOf(session) }, all, linked);
    if (!written) {
      // Not saveWorkout: a walk with the watch must not call off the reminder of today's workout, and it never waits for the internet here.
      const { error } = await supabase.from('workouts').upsert(workoutFor(id, session, measured), { onConflict: 'id', ignoreDuplicates: true });
      if (error) throw error;
    }
    const row = { id, workout_id: written?.id ?? id, started_at: new Date(session.start).toISOString(), ended_at: new Date(session.end).toISOString(), source: session.source, ...measured };
    const { error } = await supabase.from('watch_workouts').upsert(row, { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw error;
    linked.add(row.workout_id);
    added++;
  }

  // The watch was first, and the member wrote the same workout down later. What they wrote stays.
  for (const { row, copy, written } of writtenLater(known, all)) {
    const moved = await supabase.from('watch_workouts').update({ workout_id: written.id }).eq('id', row.id);
    if (moved.error) throw moved.error;
    const { error } = await supabase.from('workouts').delete().eq('id', copy.id);
    if (error) throw error;
    changed = true;
  }

  for (const row of known) {
    const session = row.workout_id && now - Date.parse(row.ended_at) < STILL_COMING ? sessionOf(row, sessions) : undefined;
    if (!session) continue;
    const measured = await phone.measure(session);
    if (!hasMore(measured, row)) continue;
    const { error } = await supabase.from('watch_workouts').update(together(measured, row)).eq('id', row.id);
    if (error) throw error;
  }
  if (added || changed) workoutsChanged();
  return added;
}

export class NotAllowed extends Error {}

let looking: Promise<number> | null = null;

/** Looks for new workouts on this phone, once at a time. */
export function lookForWorkouts(userId: string): Promise<number> {
  if (import.meta.env.MODE !== 'app') return Promise.resolve(0);
  looking ??= (async () => {
    const connection = readConnection(userId);
    if (!connection) return 0;
    const phone = await import('../lib/phoneWatch');
    if (!(await phone.isAllowed())) throw new NotAllowed();
    const now = Date.now();
    const added = await bringIn(phone, userId, connection.since, now);
    // Disconnected meanwhile? Then it stays that way.
    if (readConnection(userId)) keepConnection(userId, { ...connection, checked: now });
    return added;
  })().finally(() => { looking = null; });
  return looking;
}

/** When the app opens or comes back. What fails is tried again the next time. */
export async function lookQuietly(userId: string) {
  const connection = readConnection(userId);
  if (!connection || Date.now() - (connection.checked ?? 0) < PAUSE || !(await reachable())) return;
  await lookForWorkouts(userId).catch(() => {});
}
