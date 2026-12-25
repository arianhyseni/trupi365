import { slugOf } from '../lib/text';
import { lang, t, type Text } from './index';

interface Named {
  name: string;
  english: string;
  slug?: string;
  equipment?: Text;
  dose?: string;
}

interface InBothLanguages {
  /** The Albanian name, also while the site is in English. */
  albanian: string;
  /** The exercise page in the other language, so it can be found from there too. */
  otherSlug?: string;
}

/** Exercises with the name, address and equipment of the page's language. Below this, `name` is always the name to show. */
export function localized<T extends Record<string, Named>>(list: T): { [K in keyof T]: T[K] & InBothLanguages } {
  const entries = Object.entries(list).map(([id, exercise]) => {
    // Exercises that come from another list already are in the right language.
    if ('albanian' in exercise) return [id, exercise];
    const { name, english, slug, equipment, dose } = exercise;
    const own = { ...exercise, albanian: name, ...(slug && { otherSlug: slugOf(english) }) };
    if (lang === 'sq') return [id, own];
    return [id, {
      ...own,
      name: english,
      ...(slug && { slug: slugOf(english), otherSlug: slug }),
      ...(equipment && { equipment: t(equipment) }),
      ...(dose && { dose: dose.replace('për këmbë', t('për këmbë')) }),
    }];
  });
  return Object.fromEntries(entries);
}
