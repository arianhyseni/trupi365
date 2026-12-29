import { homeArea, type BodyArea } from '../data/bodyAreas';
import { t } from '../i18n';
import type { LibraryExercise } from '../data/library';
import { muscleNames, type Muscle } from '../data/muscles';
import { emptyWords, muscleWords, noEquipment, noEquipmentWords, sameThings } from '../data/searchWords';
import { plain } from './text';

export const muscleList = (muscles: Muscle[]) => muscles.map((m) => muscleNames[m]).join(', ');

/** The words of a text without marks, hyphens and double letters, so "T-Bar" is "t bar" and "dumbell" is a dumbbell. */
const wordsIn = (text: string) =>
  plain(text).replace(/['’]/g, '').replace(/([a-z])\1/g, '$1').split(/[^a-z0-9]+/).filter(Boolean);

/** Endings of both languages: "supet", "supit" and "supeve" are all "sup", and "rows" is "row". */
const stem = (word: string) =>
  word.replace(/(?<=...)(?:eve|ave|ive|es|it|in|ut|un|et|at|en|je|ja|a|e|i|u)$/, '').replace(/(?<=..)s$/, '');

/** Neighbouring words also as one, so "tbar" finds "T-bar" and "pushups" finds "Push-up". */
const joined = (words: string[]) =>
  words.flatMap((word, i) => [word, ...[2, 3].filter((n) => i + n <= words.length).map((n) => words.slice(i, i + n).join(''))]);

interface Searchable { source: string; names: string[]; main: string[]; rest: string[]; phrases: string[] }

const known = new Map<string, Searchable>();

function searchable(e: LibraryExercise): Searchable {
  const source = [e.name, e.albanian, e.english, e.equipment].join('|');
  const before = known.get(e.id);
  if (before?.source === source) return before;
  const names = [e.albanian, e.english].map(wordsIn);
  const text = plain(source);
  const bare = plain(e.equipment).replace(noEquipment, '');
  const muscleText = (muscles: Muscle[]) => wordsIn(muscles.map((m) => `${muscleNames[m]} ${muscleWords[m]}`).join(' '));
  const rest = [
    ...wordsIn(bare),
    ...(bare === plain(e.equipment) ? [] : wordsIn(noEquipmentWords)),
    ...sameThings.filter(([has]) => has.test(text.replace(noEquipment, ''))).flatMap(([, words]) => wordsIn(words)),
    ...muscleText(e.helping),
  ];
  const made = { source, names: names.flatMap(joined), main: muscleText(e.main), rest, phrases: names.map((n) => ` ${n.join(' ')}`) };
  known.set(e.id, made);
  return made;
}

/** Whether two words differ by at most this many letters: one missing, one too many, a wrong one, or two swapped. */
function isNear(a: string, b: string, most: number): boolean {
  if (Math.abs(a.length - b.length) > most) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (i === a.length && i === b.length) return true;
  if (most === 0) return false;
  const [x, y] = [a.slice(i), b.slice(i)];
  return isNear(x.slice(1), y, most - 1) || isNear(x, y.slice(1), most - 1) || isNear(x.slice(1), y.slice(1), most - 1)
    || (x.length > 1 && x[0] === y[1] && x[1] === y[0] && isNear(x.slice(2), y.slice(2), most - 1));
}

/** How well a typed word fits one of the words: 0 is the same word, null is not at all. */
type Fit = (typed: string, words: string[]) => number | null;

const asTyped: Fit = (typed, words) => {
  const root = stem(typed);
  if (words.includes(typed)) return 0;
  if (words.some((w) => stem(w) === root)) return 0.1;
  if (words.some((w) => w.startsWith(typed))) return 0.2;
  return typed.length > 3 && words.some((w) => w.includes(typed)) ? 0.4 : null;
};

/** The first letter must be right. A word that is still being typed is compared with the start of the longer ones. */
const withTypo: Fit = (typed, words) => {
  const most = typed.length > 7 ? 2 : 1;
  if (typed.length < 4) return null;
  const near = (word: string) => word[0] === typed[0] && (isNear(typed, word, most) || (typed.length > 4 && word.length > typed.length && isNear(typed, word.slice(0, typed.length), most)));
  return words.some(near) ? 0.6 : null;
};

/** Best is an exercise for the typed muscle, then one with the word in its name, then its equipment and helping muscles. */
function placeOf(typed: string, { names, main, rest }: Searchable, fit: Fit): number | null {
  const [byName, byMuscle, byRest] = [fit(typed, names), fit(typed, main), fit(typed, rest)];
  if (byMuscle !== null) return byName !== null ? byName : 1 + byMuscle;
  if (byName !== null) return 2 + byName;
  return byRest === null ? null : 3 + byRest;
}

/** The exercises that have every typed word, best ones first. Names count in both languages. */
export function searchExercises(list: LibraryExercise[], query: string): LibraryExercise[] {
  const all = wordsIn(plain(query).replace(noEquipment, 'bodyweight'));
  if (!all.length) return query.trim() ? [] : list;
  const telling = all.filter((word) => !emptyWords.has(word));
  const typed = telling.length ? telling : all;
  const items = list.map((exercise) => ({ exercise, item: searchable(exercise) }));

  const places = typed.map((word, i) => {
    // A letter between other words is a word of its own, as in "T bar row".
    if (word.length === 1 && i < typed.length - 1) return items.map(({ item }) => (item.names.includes(word) ? 2 : null));
    const exact = items.map(({ item }) => placeOf(word, item, asTyped));
    // Only a word that is nowhere can be a typing mistake.
    return exact.some((place) => place !== null) ? exact : items.map(({ item }) => placeOf(word, item, withTypo));
  });
  const phrase = ` ${all.join(' ')}`;
  /** The whole name comes before a part of a name, and that before the words here and there. */
  const lead = ({ phrases }: Searchable) => (phrases.includes(phrase) ? 200 : all.length > 1 && phrases.some((p) => p.includes(phrase)) ? 100 : 0);
  return items
    .map(({ exercise, item }, i) => ({
      exercise,
      fits: places.every((place) => place[i] !== null),
      place: places.reduce((sum, place) => sum + (place[i] ?? 0), 0) - lead(item),
    }))
    .filter(({ fits }) => fits)
    .sort((a, b) => a.place - b.place)
    .map(({ exercise }) => exercise);
}

/** The exercises that mainly train a part of the body. Swimming has its own part and is not in the others. */
export const exercisesOfArea = (list: LibraryExercise[], { id, muscles }: BodyArea) =>
  id === homeArea.id ? list.filter((e) => [t('Pa pajisje'), t('Mur')].includes(e.equipment)) : list.filter((e) => (muscles.length ? e.group !== 'swim' && e.main.some((m) => muscles.includes(m)) : e.group === 'swim'));

/** The exercises that train a muscle, and those where it only helps. */
export const exercisesFor = (list: LibraryExercise[], muscle: Muscle) => ({
  main: list.filter((e) => e.main.includes(muscle)),
  helping: list.filter((e) => e.helping.includes(muscle) && !e.main.includes(muscle)),
});
