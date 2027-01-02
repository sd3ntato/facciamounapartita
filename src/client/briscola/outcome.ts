import type { TableView } from '../../briscola/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { victory } from '../sides.ts';

export function renderOutcome(view: AnyView, { outcome, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  renderCounts(view, firsts => [row('punti', firsts.map(seat => String(entry(outcome.points, seat, 'points'))))]);
  renderEnding(view, { title: victory(view, outcome), detail: '' }, outcome, ready);
}
