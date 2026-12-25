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

/** Puts another word in place of a whole word, or of several in a row. A capital letter at the start stays. */
export function replaceWord(text: string, word: string, next: string): string {
  if (!word.trim()) return text;
  const whole = new RegExp(`(?<![\\p{L}\\p{N}])${escaped(word.trim())}(?![\\p{L}\\p{N}])`, 'giu');
  const start = next.charAt(0);
  const put = (found: string) => {
    const first = upper(found.charAt(0)) ? start.toUpperCase() : upper(word.trim().charAt(0)) ? start.toLowerCase() : start;
    return first + next.slice(1);
  };
  return text.split(MARK).map((part, i) => (i % 2 ? part : part.replace(whole, put))).join('');
}

export const hasWord = (text: string, word: string): boolean => replaceWord(text, word, '\u0000') !== text;
