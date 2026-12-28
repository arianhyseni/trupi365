import type { CSSProperties } from 'react';
import { phaseNames, type OwnPlan, type PlanWeek } from '../lib/ownPlan';

/** The weeks of a plan in a row, one color for each kind of phase. The weeks that are over are filled. */
export function PlanStrip({ plan: { phases }, now }: { plan: OwnPlan; now: PlanWeek | 'over' | null }) {
  const at = now === 'over' ? Infinity : now?.week ?? 0;
  let week = 0;
  return (
    <div className="plan-strip" aria-hidden="true">
      {phases.map((phase, i) => (
        <span key={i} data-kind={phase.kind} style={{ '--weeks': phase.weeks } as CSSProperties}>
          <span>{Array.from({ length: phase.weeks }, () => { week++; return <i key={week} data-on={week < at} data-now={week === at} />; })}</span>
          {/* The gray weeks are too narrow for a word. */}
          {phase.kind !== 'easy' && <small>{phaseNames[phase.kind]}</small>}
        </span>
      ))}
    </div>
  );
}
