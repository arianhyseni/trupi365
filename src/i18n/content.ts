import { slugOf } from '../lib/text';
import { lang, t, type Text } from './index';
import { wordingOf } from './wording';

interface Named {
  name: string;
  english: string;
  slug?: string;
  equipment?: Text;
  dose?: string;
}

export interface InBothLanguages {
  /** The Albanian name, also while the site is in English. */
  albanian: string;
  /** The Albanian name in the code. The admin panel can show another one, but the addresses come from this one. */
  original: string;
  slug: string;
  /** The exercise page in the other language, so it can be found from there too. */
  otherSlug: string;
}

/** Exercises with the name, address and equipment of the page's language. Below this, `name` is always the name to show. */
export function localized<T extends Record<string, Named>>(list: T): { [K in keyof T]: T[K] & InBothLanguages } {
  const entries = Object.entries(list).map(([id, exercise]) => {
    // Exercises that come from another list already are in the right language.
    if ('albanian' in exercise) return [id, exercise];
    const { name, english, slug = slugOf(name), equipment, dose } = exercise;
    const albanian = wordingOf(name);
    return [id, {
      ...exercise,
      name: lang === 'en' ? english : albanian,
      albanian,
      original: name,
      ...(lang === 'en' ? { slug: slugOf(english), otherSlug: slug } : { slug, otherSlug: slugOf(english) }),
      ...(equipment && { equipment: t(equipment) }),
      ...(dose && { dose: dose.replace('për këmbë', t('për këmbë')) }),
    }];
  });
  return Object.fromEntries(entries);
}
