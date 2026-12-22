import type { TableView } from '../../briscola/table.ts';
import type { AnyView } from '../../views.ts';
import type { Milestone } from '../milestones.ts';

function result(winners: readonly number[], you: number | null): string {
  if (winners.length === 0) return 'pari';
  return you !== null && winners.includes(you) ? 'vinta' : 'persa';
}

export function reached(before: TableView, { outcome }: TableView, view: AnyView): Milestone[] {
  return before.outcome === null && outcome !== null ? [{ kind: 'over', detail: result(outcome.winners, view.you) }] : [];
}
