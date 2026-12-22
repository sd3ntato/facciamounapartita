import type { TableView } from '../../scala40/table.ts';
import type { AnyView } from '../../views.ts';
import type { Milestone } from '../milestones.ts';

function closer(view: AnyView, seat: number | null): string {
  if (seat === null) return 'nessuno';
  if (seat === view.you) return 'io';
  return view.seats[seat]?.bot === true ? 'bot' : 'altro';
}

export function reached(before: TableView, after: TableView, view: AnyView): Milestone[] {
  const found: Milestone[] = [];
  if (before.outcome === null && after.outcome !== null) found.push({ kind: 'hand', detail: closer(view, after.outcome.closer) });
  if (before.phase !== 'over' && after.phase === 'over') found.push({ kind: 'over', detail: after.winner === view.you ? 'vinta' : 'persa' });
  return found;
}
