import { targetOf } from '../../pinnacola/score.ts';
import type { Count } from '../../pinnacola/state.ts';
import type { TableView } from '../../pinnacola/table.ts';
import type { AnyView } from '../../views.ts';
import { type Line, renderTally } from '../laying/tally.ts';

const LINES: readonly Line<Count>[] = [
  { label: 'carte calate', read: ({ cards }) => cards },
  { label: 'pinnacola pulita', read: ({ doubled }) => doubled },
  { label: 'poker', read: ({ pokers }) => pokers },
  { label: 'chiusura', read: ({ closing }) => closing },
  { label: 'carte in mano', read: ({ held }) => -held },
  { label: 'mano', read: ({ points }) => points },
];

const GRAND: Line<Count> = { label: 'pinnacolone', read: ({ grand }) => grand };

export function renderOutcome(view: AnyView, table: TableView): void {
  const grand = table.outcome?.counts.some(count => count.grand > 0) === true;
  renderTally(view, table, grand ? [GRAND, ...LINES] : LINES, { unclosed: 'mazzo finito, nessuno ha chiuso', target: targetOf(table.players.length) });
}
