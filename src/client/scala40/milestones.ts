import type { TableView } from '../../scala40/table.ts';
import type { AnyView } from '../../views.ts';
import { closer, type Milestone, reachedByHands, type Stage } from '../milestones.ts';

function stage({ phase, outcome, winner }: TableView): Stage {
  return { phase, outcome: outcome === null ? null : { winners: winner === null ? [] : [winner] } };
}

export function reached(before: TableView, after: TableView, view: AnyView): Milestone[] {
  return reachedByHands(stage(before), stage(after), view, closer(view, after.outcome?.closer ?? null));
}
