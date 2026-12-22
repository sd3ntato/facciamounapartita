import type { TableView } from '../../scopa/table.ts';
import type { AnyView } from '../../views.ts';
import { company, type Milestone } from '../milestones.ts';

export function reached(before: TableView, { outcome, phase }: TableView, view: AnyView): Milestone[] {
  const found: Milestone[] = [];
  if (before.phase === 'over' && phase !== 'over') found.push({ kind: 'started', detail: company(view) });
  if (before.outcome === null && outcome !== null) found.push({ kind: 'hand', detail: '' });
  if (before.phase !== 'over' && phase === 'over') found.push({ kind: 'over', detail: view.you !== null && outcome?.winners.includes(view.you) === true ? 'vinta' : 'persa' });
  return found;
}
