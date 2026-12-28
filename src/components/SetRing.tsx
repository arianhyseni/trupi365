import type { KeyboardEvent, ReactNode } from 'react';

const RADIUS = 78;

const at = (degrees: number) => [RADIUS * Math.sin((degrees * Math.PI) / 180), -RADIUS * Math.cos((degrees * Math.PI) / 180)].map((n) => n.toFixed(2)).join(' ');

interface Props {
  sets: { done: boolean; type?: string }[];
  /** The set on the tapes. */
  row: number;
  nameOf: (row: number) => string;
  onPick: (row: number) => void;
  /** The part of the rest that is left, from 1 to 0. The ring is the clock while someone rests. */
  rest: number | null;
  /** The round button. */
  children: ReactNode;
}

/** A ring with one part for each set, around the main button. */
export function SetRing({ sets, row, nameOf, onPick, rest, children }: Props) {
  const part = 360 / sets.length;
  const gap = sets.length > 1 ? Math.min(7, part / 6) : 0;
  return (
    <div className="set-ring">
      {rest === null ? (
        <svg viewBox="-92 -92 184 184">
          {sets.map((set, i) => {
            const [from, to] = [i * part + gap, (i + 1) * part - gap];
            const line = sets.length === 1 ? `M0 ${-RADIUS} A${RADIUS} ${RADIUS} 0 1 1 -0.01 ${-RADIUS}` : `M${at(from)} A${RADIUS} ${RADIUS} 0 ${to - from > 180 ? 1 : 0} 1 ${at(to)}`;
            const press = (e: KeyboardEvent) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              onPick(i);
            };
            return (
              <g key={i} role="button" tabIndex={0} aria-label={nameOf(i)} aria-pressed={i === row} data-done={set.done} data-type={set.type} onClick={() => onPick(i)} onKeyDown={press}>
                <path className="set-ring__touch" d={line} />
                <path d={line} />
                {/* Fills while someone holds the button. */}
                {i === row && <path className="set-ring__fill" d={line} pathLength="100" />}
              </g>
            );
          })}
        </svg>
      ) : (
        <svg viewBox="-92 -92 184 184" aria-hidden="true">
          <circle r={RADIUS} />
          <circle className="set-ring__rest" r={RADIUS} pathLength="100" strokeDasharray={`${rest * 100} 200`} />
        </svg>
      )}
      {children}
    </div>
  );
}
