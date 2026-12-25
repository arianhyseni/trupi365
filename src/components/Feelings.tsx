import { feelingNames } from '../data/aerobicsProgram';
import type { Feeling } from '../lib/training';

/** Asks how it was. One press answers. */
export const Feelings = ({ busy, onPick }: { busy: boolean; onPick: (feeling: Feeling) => void }) => (
  <div className="feelings">
    {(Object.keys(feelingNames) as Feeling[]).map((value) => (
      <button key={value} type="button" className="button button--quiet button--big" disabled={busy} onClick={() => onPick(value)}>{feelingNames[value]}</button>
    ))}
  </div>
);
