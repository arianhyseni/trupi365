import { plain } from './text';

/** Parts of a text that are not words: <b>, </b>, {count} and {count:set|sets}. */
const MARK = /(<\/?\w+>|\{\w+(?::[^{}]*)?\})/;

/** The marks as they are typed, without the words for one and many. */
const marksOf = (text: string) => text.split(MARK).filter((_, i) => i % 2 === 1).map((mark) => mark.replace(/:.*\}$/, '}'));

/** The marks of a text, each once, to show what has to stay. */
export const marksToKeep = (text: string): string[] => [...new Set(text.split(MARK).filter((_, i) => i % 2 === 1))];

/** Whether a changed text still has every value, link and bold part of the one in the code, and nothing half typed. */
export function keepsMarks(original: string, text: string): boolean {
  const tags = (marks: string[]) => marks.filter((m) => m.startsWith('<')).join();
  // Values can move, and one can be there twice. Bold words and links have to open and close in the same order.
  const values = (marks: string[]) => [...new Set(marks.filter((m) => m.startsWith('{')))].sort().join();
  const [before, after] = [marksOf(original), marksOf(text)];
  const words = text.split(MARK).filter((_, i) => i % 2 === 0).join('');
  return tags(before) === tags(after) && values(before) === values(after) && !/[<>{}]/.test(words);
}

const escaped = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const upper = (letter: string) => letter !== letter.toLowerCase();

/** Puts other words in place of whole words, or of several in a row, all in one go. A capital letter at the start stays. */
export function replaceWords(text: string, words: ReadonlyMap<string, string>): string {
  const next = new Map([...words].map(([word, other]) => [word.trim().toLowerCase(), other.trim()] as const).filter(([word]) => word));
  if (next.size === 0) return text;
  // The longest first, so "pesha dore" wins over "pesha".
  const any = [...next.keys()].sort((a, b) => b.length - a.length).map(escaped).join('|');
  const whole = new RegExp(`(?<![\\p{L}\\p{N}])(?:${any})(?![\\p{L}\\p{N}])`, 'giu');
  const put = (found: string) => {
    const other = next.get(found.toLowerCase()) ?? found;
    return upper(found.charAt(0)) ? other.charAt(0).toUpperCase() + other.slice(1) : other;
  };
  return text.split(MARK).map((part, i) => (i % 2 ? part : part.replace(whole, put))).join('');
}

/** A word without its ending: "pajisja", "pajisjen" and "pajisje" are all "pajisj". */
const stemOf = (word: string) => plain(word).replace(/^(.{3,}?)(?:[aeiu]|[eiu][nt]|es|eve|ave)$/, '$1');

/** The longest ending that a form can have after the stem, such as "eve". */
const ENDING = 3;

export interface WordForm {
  /** In lower case, as it stands in the texts. */
  form: string;
  /** How many texts have it. */
  count: number;
}

/** Every form of a word in the texts, the most common first. Also of several words in a row, and without typing ë and ç. */
export function formsOf(texts: string[], query: string): WordForm[] {
  const stems = (query.match(/[\p{L}\p{N}]+/gu) ?? []).map(stemOf);
  if (stems.length === 0 || stems[0].length < 2) return [];
  const isForm = (word: string, stem: string) => { const p = plain(word); return p.startsWith(stem) && p.length <= stem.length + ENDING; };
  const counts = new Map<string, number>();
  for (const text of texts) {
    const inText = new Set<string>();
    for (const [i, part] of text.split(MARK).entries()) {
      if (i % 2) continue;
      const words = [...part.matchAll(/[\p{L}\p{N}]+/gu)];
      words.forEach((first, at) => {
        const row = words.slice(at, at + stems.length);
        const last = row[row.length - 1];
        if (row.length < stems.length || !row.every(([word], n) => isForm(word, stems[n]))) return;
        const found = part.slice(first.index, last.index + last[0].length);
        // Words with a comma or a full stop between them do not belong together.
        if (/^[\p{L}\p{N} ]+$/u.test(found)) inText.add(found.toLowerCase());
      });
    }
    for (const form of inText) counts.set(form, (counts.get(form) ?? 0) + 1);
  }
  return [...counts].map(([form, count]) => ({ form, count })).sort((a, b) => b.count - a.count || a.form.localeCompare(b.form));
}
