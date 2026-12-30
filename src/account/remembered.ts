/**
 * What the last page loaded, kept only while the site is open. The next page shows it at once and loads it again
 * in the background, so going from page to page is not empty for a moment. Every change throws it away.
 */
const kept = new Map<string, { userId: string; value: unknown }>();
let changes = 0;

export function forget() {
  changes++;
  kept.clear();
}

export function keep<T>(name: string, userId: string, value: T) {
  kept.set(name, { userId, value });
}

export function recall<T>(name: string, userId: string | undefined): T | null {
  const known = kept.get(name);
  return known && known.userId === userId ? known.value as T : null;
}

/** Loads something and keeps it, unless something was changed meanwhile. */
export async function loadAndKeep<T>(name: string, userId: string, load: () => Promise<T>): Promise<T> {
  const before = changes;
  const value = await load();
  if (before === changes) keep(name, userId, value);
  return value;
}

/** Functions of the database that a page calls only to read. */
const readers = ['current_announcement', 'current_announcement_english', 'my_admin_account', 'new_messages', 'program_changes', 'read_answers', 'text_changes'];

/** Whether a request may change what the member has saved. */
export function mayChange(address: string, method = 'GET'): boolean {
  if (['GET', 'HEAD'].includes(method.toUpperCase())) return false;
  const [, path] = /\/rest\/v1\/([^?]*)/.exec(address) ?? [];
  return path !== undefined && !(path.startsWith('rpc/') && readers.includes(path.slice(4)));
}
