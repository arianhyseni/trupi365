import { cloneElement, Fragment, type ReactElement, type ReactNode } from 'react';
import { plural, wordsOf, type Text } from '../i18n';

interface Props {
  text: Text;
  values?: Record<string, ReactNode>;
  /** The elements for the marks in the text, such as { a: <Link to="/" /> } for <a>...</a>. <b> works by itself. */
  tags?: Record<string, ReactElement>;
}

/** A text with bold words or links in it, in the language of the page. */
export const Rich = ({ text, values = {}, tags = {} }: Props) => <>{read(wordsOf(text), values, { b: <b />, ...tags })}</>;

function read(words: string, values: Record<string, ReactNode>, tags: Record<string, ReactElement>): ReactNode[] {
  return [...words.matchAll(/<(\w+)>(.*?)<\/\1>|\{(\w+)(?::([^|}]*)\|([^}]*))?\}|[^<{]+/g)].map(([all, tag, inner, name, one, many], i) => {
    if (tag) return cloneElement(tags[tag], { key: i }, ...read(inner, values, tags));
    if (name) return <Fragment key={i}>{one === undefined ? values[name] : plural(values[name], one, many)}</Fragment>;
    return all;
  });
}
