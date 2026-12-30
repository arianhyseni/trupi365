import type { ReactNode } from 'react';

/** What stands in place of a value in the list of texts, so a sentence reads as members see it. */
const examples: Record<string, string> = {
  name: 'Emri', first_name: 'Arta', email: 'arta@shembull.com', count: '3', n: '3', number: '3', many: '3', few: '2', total: '12', left: '4', missing: '2', chosen: '3', done: '2', all: '3', more: '3',
  sets: '3', reps: '12', rounds: '4', intervals: '6', texts: '3', workouts: '3', pages: '5', page: '2', times: '3', parts: '3',
  minutes: '30', minute: '5', hours: '7', time: '07:30', rest: '60', length: '30', seconds: '30', second: '30', days: '3', days_per_week: '3', daysPerWeek: '3', weeks: '4', week: '2',
  kg: '20', weight: '60', cm: '170', age: '35', bpm: '120', speed: '5', percent: '80', mb: '10', min: '8', max: '12', from: '8', to: '12', most: '12', limit: '10',
  date: '15/03/2027', year: '2027', day: 'E premte', exercise: 'Ulje', muscle: 'gjoksi', muscles: 'gjoksi dhe supet', areas: 'gjoksi dhe supet', workout: 'Trupi A', title: 'Titulli', goal: 'Forca', level: 'Fillestar', place: 'Palestra', sport: 'Fitnes', word: 'fjala',
};

/** Shows where the words stand in a text, also inside longer words. */
function marked(text: string, words: string[]): ReactNode {
  const any = words.filter(Boolean).sort((a, b) => b.length - a.length).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  if (!any) return text;
  return text.split(new RegExp(`(${any})`, 'giu')).map((piece, i) => (i % 2 ? <mark key={i}>{piece}</mark> : piece));
}

/** A text of the site without its signs: bold words are bold, links look like links, and values have an example. */
export function Shown({ text, words = [] }: { text: string; words?: string[] }): ReactNode {
  return [...text.matchAll(/<(\w+)>(.*?)<\/\1>|\{(\w+)(?::[^|}]*\|([^}]*))?\}|[^<{]+|[<{]/gs)].map(([all, tag, inner, name, many], i) => {
    if (tag) return tag === 'b' ? <b key={i}><Shown text={inner} words={words} /></b> : <span key={i} className="accent-text"><Shown text={inner} words={words} /></span>;
    if (many !== undefined) return <span key={i}>{marked(many, words)}</span>;
    if (name) return <span key={i} className="texts__value">{examples[name] ?? '…'}</span>;
    return <span key={i}>{marked(all, words)}</span>;
  });
}
