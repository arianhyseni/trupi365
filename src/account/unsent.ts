import type { SavedWorkout } from '../lib/training';

export type Diary = Required<Pick<SavedWorkout, 'note' | 'tiredness' | 'recovery'>>;

/** A change to one workout that still waits for the internet. */
export interface Unsent {
  id: string;
  workout?: SavedWorkout;
  diary?: Diary;
  gone?: true;
}

const key = (userId: string) => `trupi365:pa-derguar:${userId}`;
const listeners = new Set<() => void>();

export function readUnsent(userId: string): Unsent[] {
  try {
    return JSON.parse(localStorage.getItem(key(userId)) ?? '[]');
  } catch {
    return [];
  }
}

/** Throws when the phone has no room, so the page never says that something is safe when it is not. */
function write(userId: string, all: Unsent[]) {
  if (all.length) localStorage.setItem(key(userId), JSON.stringify(all));
  else localStorage.removeItem(key(userId));
  listeners.forEach((listener) => listener());
}

/** Two changes of the same workout as one. What the later one does not say stays as it was, as in the database. */
export function joined(before: Unsent | undefined, next: Unsent): Unsent {
  if (!before || before.gone || next.gone) return next;
  const workout = next.workout ? { ...before.workout, ...next.workout } : before.workout;
  return { id: next.id, ...(workout && { workout }), ...((next.diary ?? before.diary) && { diary: next.diary ?? before.diary }) };
}

export const waitingFor = (userId: string, id: string) => readUnsent(userId).find((u) => u.id === id);

export const keepUnsent = (userId: string, change: Unsent) => write(userId, [...readUnsent(userId).filter((u) => u.id !== change.id), change]);

/** After it was sent. A change made meanwhile stays. */
export function dropUnsent(userId: string, sent: Unsent) {
  const all = readUnsent(userId);
  const left = all.filter((u) => u.id !== sent.id || JSON.stringify(u) !== JSON.stringify(sent));
  if (left.length < all.length) write(userId, left);
}

export const forgetUnsent = (userId: string) => write(userId, []);

export function onUnsent(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The workouts as they will be once everything is sent, newest first. */
export function withUnsent(saved: SavedWorkout[], unsent: Unsent[]): SavedWorkout[] {
  if (!unsent.length) return saved;
  const changes = new Map(unsent.map((u) => [u.id, u]));
  const known = new Set(saved.map((w) => w.id));
  const added = unsent.filter((u) => u.workout && !known.has(u.id)).map((u) => ({ ...u.workout!, ...u.diary })).reverse();
  const changed = saved.filter((w) => !changes.get(w.id)?.gone).map((w) => ({ ...w, ...changes.get(w.id)?.workout, ...changes.get(w.id)?.diary }));
  return [...added, ...changed].sort((a, b) => b.performed_on.localeCompare(a.performed_on));
}
