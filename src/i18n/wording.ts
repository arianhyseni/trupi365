import { databaseUrl, publishableKey } from '../account/database';

/** The Albanian texts that were changed in the admin panel, by the text in the code. */
export type Wording = Record<string, string>;

const KEY = 'trupi365.wording';
/** The longest a first visit waits for the changed texts, in milliseconds. After that the texts in the code are shown. */
const LONGEST_WAIT = 1500;

let changed = new Map<string, string>();

/** An Albanian text or exercise name as members see it. */
export const wordingOf = (original: string): string => changed.get(original) ?? original;

/** Uses these changes from now on, and on the next visit. Texts that are read only once change when the page loads again. */
export function applyWording(next: Wording) {
  changed = new Map(Object.entries(next));
  remember(next);
}

function remember(next: Wording) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Without storage every visit asks for them again.
  }
}

function remembered(): Wording | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

/** Asks without the Supabase client, because the texts are needed before anything else. */
async function newest(signal?: AbortSignal): Promise<Wording> {
  const answer = await fetch(`${databaseUrl}/rest/v1/rpc/text_changes`, { headers: { apikey: publishableKey }, signal });
  if (!answer.ok) throw new Error(`The changed texts did not load: ${answer.status}`);
  return answer.json();
}

/** Before the first text is shown. A returning visitor starts with the texts of the last visit, and gets newer ones on the next. */
export async function startWording() {
  const known = remembered();
  if (known) {
    changed = new Map(Object.entries(known));
    newest().then(remember).catch(() => {});
    return;
  }
  try {
    applyWording(await newest(AbortSignal.timeout(LONGEST_WAIT)));
  } catch {
    // The texts in the code are fine too.
  }
}
