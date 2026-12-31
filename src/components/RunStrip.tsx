import type { CSSProperties } from 'react';
import { runTimeline } from '../lib/runPlan';

/** A run from start to end: each piece as wide as it is long, and running higher than walking. `now` is the piece the member is in. */
export const RunStrip = ({ step, now }: { step: number; now?: number }) => (
  <div className="walk-minutes run-strip" aria-hidden="true">
    {runTimeline(step).map(({ part, pace, seconds }, i) => <i key={i} data-pace={pace ?? part} data-over={now !== undefined && i < now} data-now={i === now} style={{ '--long': seconds } as CSSProperties} />)}
  </div>
);
