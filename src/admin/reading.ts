import { equipmentOptions, soreAreas } from '../account/options';
import { supabase } from '../account/supabase';
import { programExercises } from '../data/fitnessProgram';
import { moreExercises } from '../data/moreExercises';
import { programRules } from '../data/programRules';
import { files, type ReadingProblem, type Source } from './data';
import { sendFile } from './upload';

interface Part { path: string; from: number; to: number }

/** How much of a long book is ready to be read. */
export interface Pages { done: number; all: number }

/** Claude takes about 200 full pages at once, so longer books are sent in parts. */
const PAGES_AT_ONCE = 150;

async function ask(body: object): Promise<{ ready: boolean; error?: ReadingProblem }> {
  const { data, error } = await supabase.functions.invoke('read-sources', { body });
  if (error) throw error;
  return data;
}

/** Saves what Claude has finished. False when there is no API key, so Claude only reads when asked in the project. Null when nobody knows. */
export const checkReadings = () => ask({ action: 'check' }).then(({ ready }) => ready, () => null);

/** Sends a source to Claude. Answers why it can't be read, or nothing when Claude is reading. */
export async function startReading(source: Source, onPages?: (pages: Pages) => void): Promise<ReadingProblem | undefined> {
  const isPdf = source.file_path?.endsWith('.pdf');
  let parts: Part[] = [];
  if (isPdf) {
    const found = await partsOf(source.id, source.file_path!, onPages);
    if (typeof found === 'string') return found;
    parts = found;
  }
  try {
    const { ready, error } = await ask({ action: 'start', source: source.id, parts, catalog: catalog() });
    if (!ready || error) await removeParts(source.id);
    return ready ? error : 'key';
  } catch (e) {
    await removeParts(source.id);
    throw e;
  }
}

async function partsOf(id: string, path: string, onPages?: (pages: Pages) => void): Promise<Part[] | 'unreadable'> {
  const { data, error } = await files.download(path);
  if (error) throw error;
  // Only admins who read a book need this, so it is not part of the page.
  const { PDFDocument } = await import('pdf-lib');
  // The first try fails for a file with a password.
  const book = await PDFDocument.load(await data.arrayBuffer(), { updateMetadata: false }).catch(() => null);
  if (!book) return 'unreadable';
  const pages = book.getPageCount();
  if (pages <= PAGES_AT_ONCE) return [{ path, from: 1, to: pages }];

  await removeParts(id);
  const parts: Part[] = [];
  onPages?.({ done: 0, all: pages });
  for (let from = 1; from <= pages; from += PAGES_AT_ONCE) {
    const to = Math.min(from + PAGES_AT_ONCE - 1, pages);
    const part = await PDFDocument.create();
    for (const page of await part.copyPages(book, Array.from({ length: to - from + 1 }, (_, i) => from - 1 + i))) part.addPage(page);
    const name = `parts/${id}/${from}-${to}.pdf`;
    const file = new Blob([await part.save() as BlobPart], { type: 'application/pdf' });
    try {
      await sendFile(name, file, { onProgress: (sent) => onPages?.({ done: from - 1 + Math.floor((sent / file.size) * (to - from + 1)), all: pages }) });
    } catch (e) {
      await removeParts(id);
      throw e;
    }
    parts.push({ path: name, from, to });
  }
  return parts;
}

async function removeParts(id: string) {
  const { data } = await files.list(`parts/${id}`);
  if (data?.length) await files.remove(data.map(({ name }) => `parts/${id}/${name}`));
}

/** What Claude may change, with the numbers and exercises that count today. */
function catalog(): string {
  const rules = Object.entries(programRules).map(([id, rule]) => {
    const now = rule.read();
    return `- ${id}: ${rule.label}. Now ${typeof now === 'number' ? now : `[${now.join(', ')}]`}${rule.unit && ` ${rule.unit}`}. ${typeof now === 'number' ? 'One number' : 'Two numbers'} from ${rule.min} to ${rule.max}.`;
  });
  const used = Object.entries(programExercises).map(([id, e]) => `- ${id}: ${e.english}. ${e.main.join(', ')}.`);
  const library = Object.entries(moreExercises).filter(([id]) => !(id in programExercises)).map(([id, e]) => `- ${id}: ${e.english}. ${e.main.join(', ')}. ${e.equipment}.`);
  return [
    'The rules that can change:', ...rules,
    '', 'The exercises in the programs:', ...used,
    '', 'The exercises that are only in the library:', ...library,
    '', `Names for "needs": gym, home, ${equipmentOptions.map((o) => o.value).join(', ')}.`,
    `Names for "avoid": ${soreAreas.map((a) => a.value).join(', ')}.`,
  ].join('\n');
}
